const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

// 15000 -> "Rp 15.000"
export const formatRupiah = (value: number) => rupiah.format(value);

// null / 0 -> "Free"
export const formatPrice = (value: number | null | undefined) =>
  value ? formatRupiah(value) : 'Free';