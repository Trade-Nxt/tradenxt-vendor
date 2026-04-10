# TradeNXT Vendor Portal

A modern, responsive vendor management portal built with React, TypeScript, and Tailwind CSS. Features a Blinkit-inspired yellow and black theme.

## 🎨 Theme

- **Primary Color:** Yellow (#f59e0b)
- **Secondary Color:** Black (#1a1a1a)
- **Design Inspiration:** Blinkit

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
tradenxt-vendor/
├── src/
│   ├── components/
│   │   └── layout/
│   │       └── DashboardLayout.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   └── DashboardPage.tsx
│   ├── services/
│   │   └── api.ts
│   ├── stores/
│   │   └── authStore.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env.development
├── .env.production
├── tailwind.config.js
└── package.json
```

## 🔑 Environment Variables

Create `.env.development` and `.env.production` files:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_APP_NAME=TradeNXT Vendor Portal
VITE_SUPPORT_EMAIL=vendor-support@tradenxt.com
```

## 🎯 Features

### Phase 1 (Completed)
- ✅ Login/Authentication
- ✅ Dashboard with stats
- ✅ Responsive sidebar navigation
- ✅ User profile display
- ✅ Toast notifications
- ✅ Protected routes

### Upcoming Phases
- 📦 Order Management (Phase 3)
- 🚚 Shipment Tracking (Phase 5)
- 📄 Invoice Management (Phase 6)
- 📊 Performance Analytics (Phase 6)

## 🎨 Component Library

### Buttons
```tsx
<button className="btn btn-primary">Primary Button</button>
<button className="btn btn-secondary">Secondary Button</button>
<button className="btn btn-outline">Outline Button</button>
<button className="btn btn-danger">Danger Button</button>
```

### Cards
```tsx
<div className="card">Basic Card</div>
<div className="card-hover">Hoverable Card</div>
```

### Badges
```tsx
<span className="badge badge-yellow">Yellow</span>
<span className="badge badge-green">Green</span>
<span className="badge badge-red">Red</span>
```

### Inputs
```tsx
<input className="input" placeholder="Enter text" />
<input className="input input-error" placeholder="Error state" />
```

## 🔐 Authentication

The portal uses JWT-based authentication with Zustand for state management:

```typescript
import { useAuthStore } from './stores/authStore';

// Login
const login = useAuthStore((state) => state.login);
await login(email, password);

// Logout
const logout = useAuthStore((state) => state.logout);
logout();

// Get current user
const user = useAuthStore((state) => state.user);
```

## 🛣️ Routing

Protected routes require authentication:

```typescript
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  }
/>
```

## 📱 Responsive Design

- Mobile: < 768px (Hamburger menu)
- Tablet: 768px - 1024px
- Desktop: > 1024px (Sidebar always visible)

## 🎨 Customization

### Colors
Edit `tailwind.config.js` to customize the theme:

```javascript
theme: {
  extend: {
    colors: {
      yellow: {
        DEFAULT: '#f59e0b',
        light: '#fbbf24',
        dark: '#d97706',
      },
      black: {
        DEFAULT: '#1a1a1a',
        light: '#383838',
      }
    }
  }
}
```

### Fonts
The portal uses Inter font from Google Fonts. Change in `index.html`:

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
```

## 🧪 Testing

```bash
# Run tests (when implemented)
npm run test

# Run tests with coverage
npm run test:coverage
```

## 📦 Build

```bash
# Production build
npm run build

# The build output will be in the `dist` folder
```

## 🚀 Deployment

### Azure Static Web Apps

1. Build the project:
```bash
npm run build
```

2. Deploy to Azure:
```bash
# Using Azure CLI
az staticwebapp create \
  --name tradenxt-vendor \
  --resource-group tradenxt-rg \
  --source dist
```

### Environment Variables in Production
Set these in your hosting platform:
- `VITE_API_BASE_URL`
- `VITE_APP_NAME`
- `VITE_SUPPORT_EMAIL`

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

Proprietary - TradeNXT

## 📞 Support

For support, email vendor-support@tradenxt.com

---

**Built with ❤️ using React, TypeScript, and Tailwind CSS**
