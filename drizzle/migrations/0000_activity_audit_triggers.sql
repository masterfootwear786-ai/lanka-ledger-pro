-- ============================================================================
-- Activity audit: record who did what, when.
--
-- One trigger function writes a row into public.activity_logs whenever an
-- application record is created, changed or removed by a signed-in user, so
-- "My Activity" and the admin Activity Log are complete without every screen
-- having to remember to log its own action.
-- ============================================================================

create or replace function public.log_table_activity()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_company uuid;
  v_entity uuid;
  v_action text;
  v_name text;
  v_new jsonb;
  v_old jsonb;
  v_rec jsonb;
begin
  -- Writes made without a signed-in user (migrations, system jobs) are not audited.
  if v_user is null then
    return coalesce(new, old);
  end if;

  v_new := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end;
  v_old := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end;
  v_rec := coalesce(v_new, v_old);

  v_action := case tg_op
    when 'INSERT' then 'create'
    when 'DELETE' then 'delete'
    else 'update'
  end;

  -- A soft delete (deleted_at filled in) is reported as a delete.
  if tg_op = 'UPDATE'
     and nullif(v_new ->> 'deleted_at', '') is not null
     and nullif(v_old ->> 'deleted_at', '') is null then
    v_action := 'delete';
  end if;

  begin
    v_company := nullif(v_rec ->> 'company_id', '')::uuid;
  exception when others then
    v_company := null;
  end;

  -- The company record itself belongs to the company it describes.
  if v_company is null and tg_table_name = 'companies' then
    begin
      v_company := nullif(v_rec ->> 'id', '')::uuid;
    exception when others then
      v_company := null;
    end;
  end if;

  if v_company is null then
    return coalesce(new, old);
  end if;

  begin
    v_entity := nullif(v_rec ->> 'id', '')::uuid;
  exception when others then
    v_entity := null;
  end;

  v_name := coalesce(
    v_rec ->> 'invoice_no', v_rec ->> 'order_no', v_rec ->> 'receipt_no',
    v_rec ->> 'bill_no', v_rec ->> 'payment_no', v_rec ->> 'credit_note_no',
    v_rec ->> 'debit_note_no', v_rec ->> 'return_note_no', v_rec ->> 'journal_no',
    v_rec ->> 'transaction_no', v_rec ->> 'turn_no', v_rec ->> 'template_name',
    v_rec ->> 'name', v_rec ->> 'code', v_rec ->> 'description'
  );

  begin
    insert into public.activity_logs (
      user_id, company_id, action_type, entity_type, entity_id, entity_name, details
    ) values (
      v_user,
      v_company,
      v_action,
      tg_table_name,
      v_entity,
      left(v_name, 200),
      jsonb_strip_nulls(jsonb_build_object(
        'status', nullif(v_rec ->> 'status', ''),
        'grand_total', nullif(v_rec ->> 'grand_total', ''),
        'amount', nullif(v_rec ->> 'amount', ''),
        'quantity', nullif(v_rec ->> 'quantity', ''),
        'code', nullif(v_rec ->> 'code', ''),
        'active', nullif(v_rec ->> 'active', '')
      ))
    );
  exception when others then
    -- Never block the user's own action because an audit row could not be written.
    null;
  end;

  return coalesce(new, old);
end;
$$;

revoke execute on function public.log_table_activity() from public, anon;
grant execute on function public.log_table_activity() to authenticated, service_role;

-- Attach the audit trigger to every business table.
do $$
declare
  t text;
begin
  foreach t in array array[
    'invoices', 'sales_orders', 'receipts', 'return_notes', 'credit_notes', 'debit_notes',
    'bills', 'bill_payments', 'contacts', 'items', 'journals', 'transactions', 'turns',
    'stock_movements', 'tax_rates', 'chart_of_accounts', 'companies', 'user_permissions',
    'order_templates', 'recurring_templates', 'chat_groups'
  ]
  loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;

    execute format('drop trigger if exists activity_audit on public.%I', t);
    execute format(
      'create trigger activity_audit after insert or update or delete on public.%I
         for each row execute function public.log_table_activity()',
      t
    );
  end loop;
end $$;

-- Fast access for the two audit views: a person's own history and a company's log.
create index if not exists activity_logs_user_created_idx
  on public.activity_logs (user_id, created_at desc);
create index if not exists activity_logs_company_created_idx
  on public.activity_logs (company_id, created_at desc);