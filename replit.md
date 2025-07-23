# Sales Dashboard System

## Overview

This is a vendor sales tracking application built with a modern full-stack architecture. The system allows tracking of daily phone sales and permanent TV sales for multiple vendors, with features for vendor management, sales recording, and dashboard analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **UI Framework**: Radix UI components with Tailwind CSS styling
- **Component Library**: shadcn/ui component system with "new-york" style
- **Build Tool**: Vite for development and bundling

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful API design
- **Database Integration**: Drizzle ORM with PostgreSQL
- **Session Management**: PostgreSQL session store with connect-pg-simple

### Data Storage
- **Database**: PostgreSQL (via Neon Database serverless) - IMPLEMENTED
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Centralized schema definitions in shared directory
- **Migrations**: Drizzle Kit for database migrations
- **Persistent Storage**: Vendors and historical data now persist across application restarts

## Key Components

### Database Schema
- **vendors**: Stores vendor information (number, name)
- **daily_sales**: Tracks daily sales totals per vendor
- **tv_sales_history**: Permanent record of TV sales transactions
- **phone_sales_history**: Daily phone sales transactions

### API Endpoints
- `GET/POST /api/vendors` - Vendor management
- `DELETE /api/vendors/:id` - Vendor deletion
- `POST /api/day-start` - Initialize daily sales with differences
- `POST /api/phone-sales` - Record phone sales
- `POST /api/tv-sales` - Record TV sales
- `GET /api/dashboard/:date` - Dashboard data aggregation
- `DELETE /api/day/:date` - Clear day data with security
- `PUT /api/vendor-amounts/:id` - Edit vendor amounts with security key

### Frontend Features
- Responsive dashboard with vendor cards
- Real-time sales tracking (phone and TV)
- Vendor management (add/delete)
- Day start initialization with difference tracking
- Security-protected amount editing (password: current day + 1)
- Automatic vendor sorting by performance (lowest to highest)
- Column charts with positive/negative value support
- Toast notifications for user feedback

## Data Flow

1. **Vendor Management**: Create vendors with unique numbers and names
2. **Day Initialization**: Set starting differences for each vendor
3. **Sales Recording**: Track phone sales (daily reset) and TV sales (permanent accumulation)
4. **Dashboard Display**: Aggregate and display current day totals and vendor statistics

## External Dependencies

### Database
- **Neon Database**: Serverless PostgreSQL hosting
- **Connection**: Via `@neondatabase/serverless` driver

### UI/UX
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Lucide Icons**: Consistent iconography

### Development Tools
- **Replit Integration**: Development environment optimizations
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Production bundling for server code

## Deployment Strategy

### Development
- Vite dev server for frontend with HMR
- tsx for TypeScript execution in development
- Express server with middleware for API and static serving

### Production
- Frontend: Vite build to `dist/public`
- Backend: ESBuild bundle to `dist/index.js`
- Single process serving both API and static files
- Database migrations via `drizzle-kit push`

### Environment Requirements
- `DATABASE_URL`: PostgreSQL connection string (required)
- `NODE_ENV`: Environment detection for development features

The application uses a shared TypeScript configuration and path aliases for clean imports across the monorepo structure, with careful separation of client, server, and shared code.

## Recent Changes (July 2025)

### Beta Funcional - Version Stable (July 23, 2025)
✓ **Separación de lógica de ventas**: Distingue entre ventas reales de teléfono y totales verdes para ordenamiento
✓ **Indicador "⭐ PRÓXIMO"**: Marca automáticamente al vendedor con menor total de TV para asignación prioritaria
✓ **Interfaz limpia**: Eliminados gráficos y estadísticas del pie que no funcionaban correctamente
✓ **Ordenamiento correcto**: Vendedores ordenados de menor a mayor por total verde (incluye TV para ordenamiento)
✓ **Visualización clara**: Columna "Telefonía Hoy" muestra solo ventas reales de teléfono, no ventas de TV

### Funcionalidades Core Implementadas
✓ Gestión completa de vendedores (agregar/eliminar)
✓ Inicialización diaria con diferencias de arranque
✓ Registro de ventas separado (teléfono y TV)
✓ Edición segura con contraseña (día actual + 1)
✓ Bonus automático 18% para Raquel Navalón (58153990)
✓ Persistencia en base de datos PostgreSQL

### Arquitectura de Datos
✓ **TV Sales**: Acumulativas, cuentan hacia total verde para ordenamiento
✓ **Phone Sales**: Diarias, se reinician cada día
✓ **Starting Differences**: Valores iniciales negativos para balance diario
✓ **Vendor Sorting**: Por total verde ascendente (menor a mayor rendimiento)

## Actualización Administrativa - Versión Beta Avanzada (Julio 23, 2025)

### Panel Administrativo Completo
✓ **Interfaz de Administración**: Panel independiente con acceso protegido por clave
✓ **Gestión de Transacciones**: Visualización, edición y eliminación de todas las ventas
✓ **Exportación de Datos**: Funcionalidad completa de exportación a Excel/CSV
✓ **Ventana Separada**: Visualización de datos en nueva ventana para análisis detallado
✓ **Seguridad Avanzada**: Protección con clave de administrador (admin2025)

### Nuevas Funcionalidades de Productividad
✓ **Venta Rápida**: Campo de monto único con botones directos por vendedor
✓ **Botones Inline**: Verde (teléfono) y Rojo (TV) directos en tabla de vendedores
✓ **Panel de Historial**: Visualización en tiempo real de todas las ventas del día
✓ **Tendencias Semanales**: Análisis de posiciones y rendimiento por vendedor
✓ **Atajos de Teclado**: Alt+1-4 para teléfono, Alt+Shift+1-4 para TV

### API Endpoints Administrativos
✓ `GET /api/admin/all-transactions?password=admin2025` - Obtener todas las transacciones
✓ `PUT /api/admin/phone-sale/:id` - Editar venta de teléfono
✓ `DELETE /api/admin/phone-sale/:id` - Eliminar venta de teléfono
✓ `PUT /api/admin/tv-sale/:id` - Editar venta de TV
✓ `DELETE /api/admin/tv-sale/:id` - Eliminar venta de TV

## Restyling Profesional Moderno - Versión Corporativa (Julio 23, 2025)

### Diseño Visual Transformado
✓ **Sistema de Colores Profesional**: Esquema corporativo con tonos slate, blue, emerald y rose
✓ **Logo Samsung Mejorado**: Logo corporativo con gradientes profesionales y efectos visuales
✓ **Arquitectura CSS Moderna**: Componentes modulares con clases profesionales reutilizables
✓ **Animaciones Suaves**: Transiciones y efectos hover profesionales con fade-in y slide-up
✓ **Fondo Degradado**: Background corporativo con gradiente sutil slate-blue-indigo

### Componentes Rediseñados
✓ **Header Profesional**: Fondo degradado con fecha completa y logo Samsung prominente
✓ **Venta Rápida Destacada**: Campo prominente con gradiente azul-púrpura y mayor tamaño
✓ **Botones Modernos**: Gradientes corporativos con efectos shadow y transform hover
✓ **Cards Profesionales**: Diseño elevado con bordes redondeados y sombras suaves
✓ **Tabla Empresarial**: Headers modernos, hover effects y badges profesionales
✓ **Badges Corporativos**: Diseño con gradientes y bordes para telefonia/television

### Arquitectura de Estilos
✓ **Archivo CSS Profesional**: `/client/src/styles/professional.css` con clases modernas
✓ **Clases Reutilizables**: Sistema de componentes profesionales (btn-*, card-*, badge-*)
✓ **Responsive Design**: Optimizado para dispositivos móviles y escritorio
✓ **Accesibilidad**: Contrastes adecuados y elementos focus-accessible
✓ **Performance**: Animaciones CSS optimizadas con GPU acceleration