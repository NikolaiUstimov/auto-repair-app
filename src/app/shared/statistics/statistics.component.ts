import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { StatisticRepairService } from '../../core/services/statistic-repair.service';
import { RouterLink } from '@angular/router';
import { MonthlyStatsTableComponent } from '../monthly-stats-table/monthly-stats-table.component';

@Component({
  selector: 'app-statistics',
  imports: [RouterLink, MonthlyStatsTableComponent],
  templateUrl: './statistics.component.html',
  styleUrl: './statistics.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatisticsComponent {
  private statisticRepair = inject(StatisticRepairService);

  years = this.statisticRepair.availableYears;

  //null — пользователь ещё ничего не выбирал, тогда показываем самый свежий год
  private selectedYear = signal<number | null>(null);
  activeYear = computed(() => this.selectedYear() ?? this.years()[0]);

  months = computed(() => this.statisticRepair.getYearMonths(this.activeYear()));
  hasData = computed(() => this.statisticRepair.monthlyStats().length > 0);

  onYearChange(event: Event): void {
    this.selectedYear.set(Number((event.target as HTMLSelectElement).value));
  }
}
