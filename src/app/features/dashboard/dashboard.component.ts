import { Component, computed, inject, Signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StatisticRepairService } from '../../core/services/statistic-repair.service';
import { DiagramComponent } from '../../shared/diagram/diagram.component';
import { MonthlyStatsTableComponent } from '../../shared/monthly-stats-table/monthly-stats-table.component';
import { RepairUtils } from '../../core/utils/repair-utils';

//Сколько последних месяцев показывать на главной.
//Если меняешь число — поправь и заголовок «Последние 6 месяцев» в dashboard.component.html
const RECENT_MONTHS_COUNT = 6;

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe,
    RouterLink,
    DiagramComponent,
    MonthlyStatsTableComponent,
    RouterLink,
    RouterLink,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  statisticRepair = inject(StatisticRepairService);

  totalCars: Signal<number> = computed(() => {
    const uniqueAutoLicenseNumber = new Set(
      this.statisticRepair.dataRepair().map((repair) => repair.licenseNumber.trim().toUpperCase()),
    );
    return uniqueAutoLicenseNumber.size;
  });

  totalRepairs: Signal<number> = computed(() => this.statisticRepair.dataRepair().length);

  recentMonths = computed(() => this.statisticRepair.getRecentMonths(RECENT_MONTHS_COUNT));

  totalCost: Signal<number> = computed(() => {
    return RepairUtils.sumTotals(this.statisticRepair.dataRepair());
  });
}
