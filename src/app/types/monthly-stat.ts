export interface MonthlyStat {
  //Ключ вида "2026-07" — по нему месяцы сравниваются и сортируются
  key: string;
  year: number;
  month: number;
  repairsCount: number;
  carsCount: number;
  total: number;
}
