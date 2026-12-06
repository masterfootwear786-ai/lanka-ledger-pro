import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface CompanyBrand {
  company: { name: string; logo_url: string | null } | null;
  userName: string | null;
}

/** Company name/logo plus the signed-in person's name, for workspace headers. */
export const useCompanyBrand = () => {
  const { user } = useAuth();
  const [brand, setBrand] = useState<CompanyBrand>({ company: null, userName: null });

  useEffect(() => {
    let cancelled = false;

    const fetchBrand = async () => {
      if (!user) {
        setBrand({ company: null, userName: null });
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, full_name')
        .eq('id', user.id)
        .single();

      if (cancelled) return;
      setBrand((current) => ({ ...current, userName: profile?.full_name ?? null }));

      if (!profile?.company_id) return;

      const { data: company } = await supabase
        .from('companies')
        .select('name, logo_url')
        .eq('id', profile.company_id)
        .single();

      if (!cancelled) setBrand({ company, userName: profile?.full_name ?? null });
    };

    fetchBrand();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return brand;
};
