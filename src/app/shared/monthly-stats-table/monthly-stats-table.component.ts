import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MonthlyStat } from '../../types/monthly-stat';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-monthly-stats-table',
  imports: [CurrencyPipe],
  templateUrl: './monthly-stats-table.component.html',
  styleUrl: './monthly-stats-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthlyStatsTableComponent {
  stats = input.required<MonthlyStat[]>();

  //Intl вместо пайпа date: не зависит от того, какие данные локали зарегистрированы в Angular
  private readonly monthFormatter = new Intl.DateTimeFormat('ru-RU', { month: 'long' });

  //Подпись месяца считается один раз на строку, а не при каждой проверке шаблона
  rows = computed(() =>
    this.stats().map((stat) => {
      const name = this.monthFormatter.format(new Date(stat.year, stat.month - 1, 1));
      return { ...stat, label: `${name.charAt(0).toUpperCase()}${name.slice(1)} ${stat.year}` };
    }),
  );
}
