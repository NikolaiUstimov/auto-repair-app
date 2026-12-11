import { computed, inject, Injectable, signal } from '@angular/core';
import { RepairType } from '../../types/repair-type';
import { IndexedDBService } from './indexed-db.service';
import { DateUtils } from '../utils/date-utils';
import { MonthlyStat } from '../../types/monthly-stat';
import { RepairUtils } from '../utils/repair-utils';

@Injectable({
  providedIn: 'root',
})
export class StatisticRepairService {
  private readonly indexedDBService = inject(IndexedDBService);

  private readonly _dataRepair = signal<RepairType[]>([]);
  readonly dataRepair = this._dataRepair.asReadonly();

  private readonly _isLoading = signal<boolean>(true);
  readonly isLoading = this._isLoading.asReadonly();

  //Помесячная статистика по всем месяцам, где были ремонты (от старых к новым).
  //Единственное место, где считаются эти цифры: диаграмма, таблица на главной
  //и страница статистики берут их отсюда, поэтому расходиться не могут.
  readonly monthlyStats = computed<MonthlyStat[]>(() => {
    const groups = new Map<string, { year: number; month: number; repairs: RepairType[] }>();

    for (const repair of this.dataRepair()) {
      const date = DateUtils.parseDate(repair.createdAt);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const key = this.makeMonthKey(year, month);

      let group = groups.get(key);
      if (!group) {
        group = { year, month, repairs: [] };
        groups.set(key, group);
      }

      group.repairs.push(repair);
    }

    return [...groups.entries()]
      .sort(([KeyA], [KeyB]) => KeyA.localeCompare(KeyB))
      .map(([key, group]) => ({
        key,
        year: group.year,
        month: group.month,
        //Ремонт - это запись; доп. работы отдельными ремонтами не считаются
        repairsCount: group.repairs.length,
        //Госномер вводится руками - приводим к единому виду, к uppercase
        //чтобы не было ошибок из-за разного регистра
        carsCount: new Set(group.repairs.map((repair) => repair.licenseNumber.trim().toUpperCase()))
          .size,
        //Итог записей месяца: основная работа + доп. работы
        //Доп. сумма относится к месяцу самой записи, а не ко дню, когда её дописали
        total: RepairUtils.sumTotals(group.repairs),
      }));
  });

  private readonly monthlyStatsByKey = computed(
    () => new Map(this.monthlyStats().map((stat) => [stat.key, stat] as const)),
  );

  //Годы для переключателя: от самого раннего года с данными до текущего (новые первыми).
  //Текущая дата здесь не отслеживается реактивно — после смены месяца при открытом
  //приложении она обновится при следующем пересчёте (новая запись, перезапуск).
  readonly availableYears = computed<number[]>(() => {
    const currentYear = new Date().getFullYear();
    const dataYears = this.monthlyStats().map((stat) => stat.year);
    const firstYear = Math.min(currentYear, ...dataYears);
    const lastYear = Math.max(currentYear, ...dataYears);

    const years: number[] = [];
    for (let year = lastYear; year >= firstYear; year--) {
      years.push(year);
    }

    return years;
  });

  constructor() {
    this.loadRepairs().then();
  }

  //Получение всех записей
  private async loadRepairs(): Promise<void> {
    try {
      const repairs = await this.indexedDBService.getAllRepairs();

      this._dataRepair.set(this.toDisplayOrder(repairs));
    } catch (error) {
      console.error('Не удалось загрузить записи из IndexedDB', error);
    } finally {
      this._isLoading.set(false);
    }
  }

  //Метод сортировки по дате создания (хронология)
  private sortByCreatedAt(repairs: RepairType[]): RepairType[] {
    return [...repairs].sort(
      (a, b) =>
        DateUtils.parseDate(a.createdAt).getTime() - DateUtils.parseDate(b.createdAt).getTime(),
    );
  }

  //Порядок отображения в списке - новые записи сверху списка
  private toDisplayOrder(repairs: RepairType[]): RepairType[] {
    return this.sortByCreatedAt(repairs).reverse();
  }

  //Добавление записи
  async addRepair(repair: RepairType): Promise<void> {
    await this.indexedDBService.addRepair(repair);
    //Здесь запись добавляется в начало списка и она уже новая по хронологии
    //поэтому сортировать при обновлении не нужно
    this._dataRepair.update((list) => [repair, ...list]);
  }

  //Удаление записи по id
  async deleteRepair(id: string): Promise<void> {
    await this.indexedDBService.deleteRepair(id);

    this._dataRepair.update((list) => list.filter((repair) => repair.id !== id));
  }

  //Обновление/редактирование существующей записи
  async updateRepair(repair: RepairType): Promise<void> {
    await this.indexedDBService.addRepair(repair); //addRepair делает db.put - это upset по id

    this._dataRepair.update((list) => list.map((item) => (item.id === repair.id ? repair : item)));
  }

  //Последние count календарных месяцев до текущего включительно (новые первыми).
  //Месяцы без ремонтов остаются в списке с нулями — так окно всегда одного размера
  //и видно провал в месяце без работы.
  getRecentMonths(count: number): MonthlyStat[] {
    const byKey = this.monthlyStatsByKey();
    const now = new Date();
    const months: MonthlyStat[] = [];

    for (let offset = 0; offset < count; offset++) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push(this.statForMonth(byKey, date.getFullYear(), date.getMonth() + 1));
    }

    return months;
  }

  //Месяцы выбранного года (новые первыми), тоже с нулями для пустых.
  //Для текущего года — только до текущего месяца, чтобы не показывать будущее.
  getYearMonths(year: number): MonthlyStat[] {
    const byKey = this.monthlyStatsByKey();
    const now = new Date();
    const lastMonth = year === now.getFullYear() ? now.getMonth() + 1 : 12;
    const months: MonthlyStat[] = [];

    for (let month = lastMonth; month >= 1; month--) {
      months.push(this.statForMonth(byKey, year, month));
    }

    return months;
  }

  private statForMonth(byKey: Map<string, MonthlyStat>, year: number, month: number): MonthlyStat {
    const key = this.makeMonthKey(year, month);
    return byKey.get(key) ?? { key, year, month, repairsCount: 0, carsCount: 0, total: 0 };
  }

  private makeMonthKey(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`;
  }
}
