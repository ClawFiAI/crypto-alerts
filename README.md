# Crypto Alerts

[![npm version](https://badge.fury.io/js/crypto-alerts.svg)](https://www.npmjs.com/package/crypto-alerts)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Price and volume alert system for cryptocurrency tokens.

## Features

- 📈 Price above/below alerts
- 📉 Price change alerts
- 📊 Volume spike detection
- 💧 Liquidity drop alerts
- 🔔 Webhook notifications
- ⚡ Real-time checking

## Installation

```bash
npm install crypto-alerts
```

## Quick Start

```typescript
import { AlertManager, createPriceAboveAlert } from 'crypto-alerts';

const manager = new AlertManager((notification) => {
  console.log('Alert triggered:', notification.message);
});

// Create alert
manager.createAlert(createPriceAboveAlert('0x...', 'ethereum', 0.001));

// Check against current prices
const prices = [
  { token: '0x...', chain: 'ethereum', price: 0.0012, ... }
];

const triggered = manager.checkAlerts(prices);
```

## Alert Types

| Type | Description |
|------|-------------|
| `price_above` | Token price exceeds threshold |
| `price_below` | Token price drops below threshold |
| `price_change` | Price changes by percentage |
| `volume_spike` | Volume exceeds threshold |
| `liquidity_drop` | Liquidity falls below threshold |

## API

### AlertManager

```typescript
const manager = new AlertManager(onNotify?);

// Create alert
const alert = manager.createAlert({
  type: 'price_above',
  token: '0x...',
  chain: 'ethereum',
  condition: { operator: '>', value: 0.001 },
  enabled: true,
});

// Manage alerts
manager.getAlert(id);
manager.getAllAlerts();
manager.getTokenAlerts(token, chain?);
manager.deleteAlert(id);
manager.toggleAlert(id, enabled);
manager.resetAlert(id);

// Check prices
manager.checkAlerts(prices);
```

### Helper Functions

```typescript
import { 
  createPriceAboveAlert,
  createPriceBelowAlert,
  createPriceChangeAlert,
} from 'crypto-alerts';

// Quick alert creation
const above = createPriceAboveAlert('0x...', 'ethereum', 0.001);
const below = createPriceBelowAlert('0x...', 'bsc', 0.0005);
const change = createPriceChangeAlert('0x...', 'base', 10, '1h');
```

## Types

```typescript
interface Alert {
  id: string;
  type: AlertType;
  token: string;
  chain: string;
  condition: AlertCondition;
  enabled: boolean;
  triggered: boolean;
  webhook?: string;
}

interface AlertNotification {
  alert: Alert;
  currentValue: number;
  message: string;
  timestamp: number;
}
```

## License

MIT © [ClawFi](https://github.com/ClawFiAI)
