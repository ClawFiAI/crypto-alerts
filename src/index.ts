/**
 * Crypto Alerts - Price and volume alert system
 */

export type AlertType = 'price_above' | 'price_below' | 'price_change' | 'volume_spike' | 'liquidity_drop';

export interface Alert {
  id: string;
  type: AlertType;
  token: string;
  chain: string;
  condition: AlertCondition;
  enabled: boolean;
  triggered: boolean;
  triggeredAt?: number;
  createdAt: number;
  webhook?: string;
  metadata?: Record<string, unknown>;
}

export interface AlertCondition {
  operator: '>' | '<' | '>=' | '<=' | '==' | 'change';
  value: number;
  timeframe?: string; // '1h', '24h', etc.
}

export interface TokenPrice {
  token: string;
  chain: string;
  price: number;
  priceChange1h: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
}

export interface AlertNotification {
  alert: Alert;
  currentValue: number;
  message: string;
  timestamp: number;
}

/**
 * Alert Manager
 */
export class AlertManager {
  private alerts: Map<string, Alert> = new Map();
  private onNotify?: (notification: AlertNotification) => void;

  constructor(onNotify?: (notification: AlertNotification) => void) {
    this.onNotify = onNotify;
  }

  /**
   * Create a new alert
   */
  createAlert(params: Omit<Alert, 'id' | 'triggered' | 'createdAt'>): Alert {
    const alert: Alert = {
      ...params,
      id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      triggered: false,
      createdAt: Date.now(),
    };
    this.alerts.set(alert.id, alert);
    return alert;
  }

  /**
   * Get alert by ID
   */
  getAlert(id: string): Alert | undefined {
    return this.alerts.get(id);
  }

  /**
   * Get all alerts
   */
  getAllAlerts(): Alert[] {
    return Array.from(this.alerts.values());
  }

  /**
   * Get alerts for a specific token
   */
  getTokenAlerts(token: string, chain?: string): Alert[] {
    return this.getAllAlerts().filter(a => 
      a.token === token && (!chain || a.chain === chain)
    );
  }

  /**
   * Delete an alert
   */
  deleteAlert(id: string): boolean {
    return this.alerts.delete(id);
  }

  /**
   * Enable/disable alert
   */
  toggleAlert(id: string, enabled: boolean): void {
    const alert = this.alerts.get(id);
    if (alert) {
      alert.enabled = enabled;
    }
  }

  /**
   * Reset triggered state
   */
  resetAlert(id: string): void {
    const alert = this.alerts.get(id);
    if (alert) {
      alert.triggered = false;
      alert.triggeredAt = undefined;
    }
  }

  /**
   * Check if condition is met
   */
  private checkCondition(alert: Alert, price: TokenPrice): boolean {
    const { type, condition } = alert;
    let currentValue: number;

    switch (type) {
      case 'price_above':
      case 'price_below':
        currentValue = price.price;
        break;
      case 'price_change':
        currentValue = condition.timeframe === '1h' 
          ? price.priceChange1h 
          : price.priceChange24h;
        break;
      case 'volume_spike':
        currentValue = price.volume24h;
        break;
      case 'liquidity_drop':
        currentValue = price.liquidity;
        break;
      default:
        return false;
    }

    switch (condition.operator) {
      case '>': return currentValue > condition.value;
      case '<': return currentValue < condition.value;
      case '>=': return currentValue >= condition.value;
      case '<=': return currentValue <= condition.value;
      case '==': return currentValue === condition.value;
      case 'change': return Math.abs(currentValue) >= condition.value;
      default: return false;
    }
  }

  /**
   * Check all alerts against current prices
   */
  checkAlerts(prices: TokenPrice[]): AlertNotification[] {
    const notifications: AlertNotification[] = [];

    for (const alert of this.alerts.values()) {
      if (!alert.enabled || alert.triggered) continue;

      const price = prices.find(p => 
        p.token === alert.token && p.chain === alert.chain
      );
      if (!price) continue;

      if (this.checkCondition(alert, price)) {
        alert.triggered = true;
        alert.triggeredAt = Date.now();

        const notification: AlertNotification = {
          alert,
          currentValue: price.price,
          message: this.formatMessage(alert, price),
          timestamp: Date.now(),
        };

        notifications.push(notification);
        this.onNotify?.(notification);
      }
    }

    return notifications;
  }

  /**
   * Format alert message
   */
  private formatMessage(alert: Alert, price: TokenPrice): string {
    const symbol = alert.token.slice(0, 8);
    switch (alert.type) {
      case 'price_above':
        return `${symbol} price is above $${alert.condition.value} (current: $${price.price.toFixed(6)})`;
      case 'price_below':
        return `${symbol} price is below $${alert.condition.value} (current: $${price.price.toFixed(6)})`;
      case 'price_change':
        return `${symbol} ${alert.condition.timeframe || '24h'} change: ${price.priceChange24h.toFixed(2)}%`;
      case 'volume_spike':
        return `${symbol} volume spike: $${price.volume24h.toLocaleString()}`;
      case 'liquidity_drop':
        return `${symbol} liquidity dropped to $${price.liquidity.toLocaleString()}`;
      default:
        return `Alert triggered for ${symbol}`;
    }
  }
}

// Convenience functions
export function createPriceAboveAlert(token: string, chain: string, price: number): Omit<Alert, 'id' | 'triggered' | 'createdAt'> {
  return {
    type: 'price_above',
    token,
    chain,
    condition: { operator: '>', value: price },
    enabled: true,
  };
}

export function createPriceBelowAlert(token: string, chain: string, price: number): Omit<Alert, 'id' | 'triggered' | 'createdAt'> {
  return {
    type: 'price_below',
    token,
    chain,
    condition: { operator: '<', value: price },
    enabled: true,
  };
}

export function createPriceChangeAlert(token: string, chain: string, percentChange: number, timeframe: string = '24h'): Omit<Alert, 'id' | 'triggered' | 'createdAt'> {
  return {
    type: 'price_change',
    token,
    chain,
    condition: { operator: 'change', value: percentChange, timeframe },
    enabled: true,
  };
}

export default AlertManager;
