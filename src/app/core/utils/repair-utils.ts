import { RepairType } from '../../types/repair-type';

export class RepairUtils {
  //Сумма всех дополнительных работ записи.
  //У старых записей поля extraWorks нет вовсе — это просто 0.
  static getExtraTotal(repair: RepairType): number {
    const sum = (repair.extraWorks ?? []).reduce(
      (acc, work) => acc + RepairUtils.toMoney(work.price),
      0,
    );

    return RepairUtils.roundToKopecks(sum);
  }

  //Итоговая сумма записи: основная работа + доп. работы.
  //Единственное место, где считается итог: карточка, главная, таблица по месяцам,
  //диаграмма и страница статистики берут его отсюда, поэтому расходиться не могут.
  static getTotal(repair: RepairType): number {
    return RepairUtils.roundToKopecks(
      RepairUtils.toMoney(repair.price) + RepairUtils.getExtraTotal(repair),
    );
  }

  static sumTotals(repairs: RepairType[]): number {
    const kopecks = repairs.reduce(
      (acc, repair) => acc + Math.round(RepairUtils.getTotal(repair) * 100),
      0,
    );

    return kopecks / 100;
  }

  //Number(...) || 0 — у старых записей цена могла сохраниться строкой,
  //а пустое поле формы даёт null/NaN; в сумму это попадать не должно
  private static toMoney(value: unknown): number {
    return Number(value) || 0;
  }

  //Сложение дробных чисел даёт хвосты вроде 0.1 + 0.2 = 0.30000000000000004,
  //поэтому округляем до копеек
  private static roundToKopecks(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
