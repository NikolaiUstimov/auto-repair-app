import { Component, computed, inject } from '@angular/core';
import { StatisticRepairService } from '../../core/services/statistic-repair.service';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import type { EChartsCoreOption } from 'echarts/core';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer]);

@Component({
  selector: 'app-diagram',
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  standalone: true,
  templateUrl: './diagram.component.html',
  styleUrl: './diagram.component.scss',
})
export class DiagramComponent {
  statisticRepair = inject(StatisticRepairService);

  chartOptions = computed<EChartsCoreOption>(() => {
    const data = this.statisticRepair.monthlyStats();

    return {
      textStyle: {
        fontSize: 14,
      },
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['Ремонтов', 'Общая сумма'],
      },
      xAxis: {
        type: 'category',
        data: data.map((d) => `${String(d.month).padStart(2, '0')}.${d.year}`),
      },
      yAxis: [
        {
          type: 'value',
          name: 'Количество',
        },
        {
          type: 'value',
          name: 'Сумма',
        },
      ],
      series: [
        {
          name: 'Ремонтов',
          type: 'line',
          smooth: true,
          areaStyle: {
            opacity: 0.9,
          },
          yAxisIndex: 0,
          data: data.map((d) => d.repairsCount),
        },
        {
          name: 'Общая сумма',
          type: 'line',
          smooth: true,
          areaStyle: {
            opacity: 0.3,
          },
          yAxisIndex: 1,
          data: data.map((d) => d.total),
        },
      ],
    };
  });
}
