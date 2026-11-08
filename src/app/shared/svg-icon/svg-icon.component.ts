import { Component, Input } from '@angular/core';

@Component({
  // Атрибутный компонент на нативном <svg>: так внутри остаётся настоящий <svg>
  // для <use>, а стили родителя (.card__crud svg) продолжают работать.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'svg[icon]',
  standalone: true,
  template: '<svg:use [attr.href]="href"></svg:use>',
  styles: [''],
})
export class SvgIconComponent {
  @Input() icon = '';

  get href() {
    return `icons/svg/${this.icon}.svg#${this.icon}`;
  }
}
