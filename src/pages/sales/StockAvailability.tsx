import { useCallback, useEffect, useMemo, useState } from 'react';
import { SizeQty } from "@/components/inventory/SizeQty";
import { Boxes, Eye, PackageCheck, RefreshCw, Search, Shapes, Warehouse } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import {
  buildSalesStockRows,
  SALES_STOCK_SIZES,
  SalesStockItem,
  SalesStockQuantity,
  SalesStockType,
} from '@/lib/salesStock';
import { cn } from '@/lib/utils';

const stockTypeOptions: { value: SalesStockType; label: string; detail: string }[] = [
  { value: 'all', label: 'All Stock', detail: 'Lorry + Warehouse' },
  { value: 'lorry', label: 'Lorry', detail: 'Lorry stock only' },
  { value: 'store', label: 'Warehouse', detail: 'Warehouse stock only' },
];

export default function StockAvailability() {
  const [items, setItems] = useState<SalesStockItem[]>([]);
  const [stock, setStock] = useState<SalesStockQuantity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [artNoFilter, setArtNoFilter] = useState('all');
  const [colorFilter, setColorFilter] = useState('all');
  const [stockType, setStockType] = useState<SalesStockType>('all');

  const fetchStock = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsResult, stockResult] = await Promise.all([
        supabase
          .from('items')
          .select('id, code, name, color')
          .eq('active', true)
          .is('deleted_at', null)
          .order('code'),
        supabase
          .from('stock_by_size')
          .select('item_id, size, quantity, stock_type')
          .in('stock_type', ['lorry', 'store']),
      ]);

      if (itemsResult.error) throw itemsResult.error;
      if (stockResult.error) throw stockResult.error;

      setItems(itemsResult.data || []);
      setStock(stockResult.data || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to load stock availability');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  const rows = useMemo(() => buildSalesStockRows(items, stock, stockType), [items, stock, stockType]);
  const artNumbers = useMemo(
    () => Array.from(new Set(rows.map((row) => row.artNo))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [rows],
  );
  const colors = useMemo(
    () => Array.from(new Set(rows.map((row) => row.color))).filter((color) => color !== '—').sort(),
    [rows],
  );

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSearch = !query || [row.artNo, row.name, row.color].some((value) => value.toLowerCase().includes(query));
      const matchesArtNo = artNoFilter === 'all' || row.artNo === artNoFilter;
      const matchesColor = colorFilter === 'all' || row.color === colorFilter;
      return matchesSearch && matchesArtNo && matchesColor;
    });
  }, [rows, searchTerm, artNoFilter, colorFilter]);

  const totalPairs = filteredRows.reduce((sum, row) => sum + row.total, 0);
  const availableArtNumbers = new Set(filteredRows.filter((row) => row.total > 0).map((row) => row.artNo)).size;
  const availableSizes = SALES_STOCK_SIZES.filter((size) =>
    filteredRows.some((row) => row.quantities[size] > 0),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Boxes className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold">Stock Availability</h1>
              <Badge variant="secondary" className="gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                Read only
              </Badge>
            </div>
            <p className="mt-1 text-muted-foreground">Available pairs by Art No and size. Stock cannot be changed here.</p>
          </div>
        </div>
        <Button variant="outline" onClick={fetchStock} disabled={loading} className="gap-2 self-start sm:self-auto">
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          Refresh stock
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="flex items-center gap-4 pt-6">
            <PackageCheck className="h-8 w-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Available Pairs</p>
              <p className="text-2xl font-bold">{totalPairs.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <Shapes className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Art Nos in Stock</p>
              <p className="text-2xl font-bold">{availableArtNumbers}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 pt-6">
            <Warehouse className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Sizes Available</p>
              <p className="text-2xl font-bold">{availableSizes} <span className="text-sm font-normal text-muted-foreground">of 7</span></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Stock by Art No & Size</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Select a stock location to see its exact quantities.</p>
            </div>
            <div className="grid grid-cols-1 gap-2 rounded-xl bg-muted p-1.5 sm:grid-cols-3">
              {stockTypeOptions.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  variant={stockType === option.value ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setStockType(option.value)}
                  className="flex h-auto flex-col py-2"
                  aria-pressed={stockType === option.value}
                >
                  <span>{option.label}</span>
                  <span className={cn('text-[10px] font-normal', stockType === option.value ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                    {option.detail}
                  </span>
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(220px,1fr)_180px_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search Art No, design or colour..."
                className="pl-10"
                aria-label="Search stock"
              />
            </div>
            <Select value={artNoFilter} onValueChange={setArtNoFilter}>
              <SelectTrigger aria-label="Filter by Art No"><SelectValue placeholder="All Art Nos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Art Nos</SelectItem>
                {artNumbers.map((artNo) => <SelectItem key={artNo} value={artNo}>{artNo}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={colorFilter} onValueChange={setColorFilter}>
              <SelectTrigger aria-label="Filter by colour"><SelectValue placeholder="All Colours" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Colours</SelectItem>
                {colors.map((color) => <SelectItem key={color} value={color}>{color}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="py-16 text-center text-muted-foreground">Loading available stock...</div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="min-w-32">Art No</TableHead>
                    <TableHead className="min-w-28">Colour</TableHead>
                    <TableHead className="min-w-44">Design</TableHead>
                    {SALES_STOCK_SIZES.map((size) => (
                      <TableHead key={size} className="w-16 text-center">{size}</TableHead>
                    ))}
                    <TableHead className="min-w-24 text-right">Total Pairs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={11} className="py-16 text-center">
                        <Boxes className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                        <p className="font-medium">No matching stock found</p>
                        <p className="mt-1 text-sm text-muted-foreground">Try another Art No, colour or stock location.</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRows.map((row) => (
                      <TableRow key={row.itemId}>
                        <TableCell className="font-mono font-semibold text-primary">{row.artNo}</TableCell>
                        <TableCell>{row.color}</TableCell>
                        <TableCell className="font-medium">{row.name}</TableCell>
                        {SALES_STOCK_SIZES.map((size) => {
                          const quantity = row.quantities[size];
                          return (
                            <TableCell key={size} className="p-2 text-center">
                              <span className={cn(
                                'inline-flex min-w-9 justify-center rounded-md px-2 py-1 text-sm tabular-nums',
                                quantity > 0 && 'bg-success/10 font-semibold text-success',
                                quantity === 0 && 'text-muted-foreground/60',
                                quantity < 0 && 'bg-destructive/10 font-semibold text-destructive',
                              )}>
                                <SizeQty code={row.artNo} column={size} qty={quantity} />
                              </span>
                            </TableCell>
                          );
                        })}
                        <TableCell className={cn('text-right text-base font-bold tabular-nums', row.total < 0 && 'text-destructive')}>
                          {row.total.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
          {!loading && filteredRows.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              Showing {filteredRows.length} design{filteredRows.length === 1 ? '' : 's'} · Quantities are pairs
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
