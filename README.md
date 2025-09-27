# Sistema de Talleres UMG

Sistema web full-stack para la gestión de talleres universitarios. Permite a los estudiantes registrarse, verificar su identidad académica y inscribirse en talleres disponibles.

## 🚀 Características

- **Autenticación segura** con verificación por correo electrónico
- **Gestión de talleres** con horarios y cupos limitados
- **Panel de administración** para gestionar talleres y participantes
- **Interfaz responsive** desarrollada con React y TypeScript
- **API RESTful** con validación robusta de datos
- **Base de datos** gestionada con Prisma ORM

## 🏗️ Arquitectura

```
📦 Requerimiento UMG/
├── 📁 backend/          # API en Node.js + TypeScript + Express
│   ├── 📁 src/
│   │   ├── 📁 controllers/    # Controladores HTTP
│   │   ├── 📁 services/       # Lógica de negocio
│   │   ├── 📁 routes/         # Definición de rutas
│   │   ├── 📁 middlewares/    # Middleware de autenticación
│   │   ├── 📁 validations/    # Esquemas de validación (Zod)
│   │   └── 📁 config/         # Configuración y logger
│   └── 📁 prisma/             # Esquemas y migraciones DB
├── 📁 frontend/         # Aplicación React + TypeScript + Vite
│   └── 📁 frontend-app/
│       ├── 📁 src/
│       │   ├── 📁 components/   # Componentes reutilizables
│       │   ├── 📁 pages/        # Páginas principales
│       │   └── 📁 services/     # Servicios de API
│       └── 📁 public/           # Recursos estáticos
└── 📄 README.md         # Este archivo
```

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js** + **Express** - Servidor web
- **TypeScript** - Tipado estático
- **Prisma ORM** - Gestión de base de datos
- **Zod** - Validación de esquemas
- **JWT** - Autenticación
- **Nodemailer** - Envío de correos

### Frontend
- **React 18** - Librería de UI
- **TypeScript** - Tipado estático
- **Vite** - Herramientas de desarrollo
- **React Router** - Navegación
- **Axios** - Cliente HTTP
- **Tailwind CSS** - Estilos (opcional)

### Base de Datos
- **SQLite** (desarrollo) / **PostgreSQL** (producción)

## 🚀 Instalación y Configuración

### Prerrequisitos
- **Node.js** 18 o superior
- **npm** o **yarn**
- **Git**

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/requerimiento-umg.git
cd requerimiento-umg
```

### 2. Configurar Backend

```bash
cd backend
npm install
```

#### Configurar variables de entorno
```bash
cp .env.example .env
```

Edita el archivo `.env` con tus configuraciones:
```env
# Base de datos
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="tu_jwt_secret_super_seguro"
JWT_REFRESH_SECRET="tu_refresh_secret_super_seguro"

# Email (opcional para desarrollo)
EMAIL_HOST="smtp.gmail.com"
EMAIL_PORT="587"
EMAIL_USER="tu-email@gmail.com"
EMAIL_PASS="tu-app-password"

# Puerto del servidor
PORT="3001"
```

#### Inicializar base de datos
```bash
npx prisma migrate deploy
npx prisma generate
```

#### Iniciar servidor de desarrollo
```bash
npm run dev
```

El backend estará disponible en `http://localhost:3001`

### 3. Configurar Frontend

```bash
cd ../frontend/frontend-app
npm install
```

#### Iniciar aplicación de desarrollo
```bash
npm run dev
```

El frontend estará disponible en `http://localhost:5173`

## 📝 Scripts Disponibles

### Backend
- `npm run dev` - Servidor en modo desarrollo con recarga automática
- `npm run build` - Compilar TypeScript a JavaScript
- `npm run start` - Ejecutar versión compilada
- `npm run lint` - Ejecutar ESLint

### Frontend
- `npm run dev` - Servidor de desarrollo
- `npm run build` - Crear build de producción
- `npm run preview` - Previsualizar build de producción
- `npm run lint` - Ejecutar ESLint

## 🔌 API Endpoints

| Endpoint | Método | Descripción | Autenticación |
|----------|--------|-------------|---------------|
| `/api/health` | GET | Estado del servidor | ❌ |
| `/api/auth/register` | POST | Registro de usuario | ❌ |
| `/api/auth/login` | POST | Iniciar sesión | ❌ |
| `/api/auth/verify-email` | POST | Verificar correo | ❌ |
| `/api/catalog` | GET | Lista de talleres públicos | ❌ |
| `/api/workshops` | GET | Gestión de talleres | ✅ |
| `/api/workshops/:id/enroll` | POST | Inscribirse en taller | ✅ |

> **Nota**: Los endpoints marcados con ✅ requieren autenticación via header `Authorization: Bearer <token>`

## 🗄️ Esquema de Base de Datos

```sql
-- Usuarios del sistema
User {
  id: String (UUID)
  email: String (unique)
  password: String (hash)
  firstName: String
  lastName: String
  isVerified: Boolean
  createdAt: DateTime
}

-- Talleres disponibles
Workshop {
  id: String (UUID)
  title: String
  description: String
  maxCapacity: Integer
  currentEnrollment: Integer
  startDate: DateTime
  endDate: DateTime
  isActive: Boolean
  createdAt: DateTime
}

-- Inscripciones a talleres
Enrollment {
  id: String (UUID)
  userId: String
  workshopId: String
  enrolledAt: DateTime
}
```

## 🚀 Despliegue

### Backend (Node.js)
1. Configurar variables de entorno de producción
2. Ejecutar `npm run build`
3. Configurar base de datos PostgreSQL
4. Ejecutar migraciones: `npx prisma migrate deploy`
5. Iniciar: `npm run start`

### Frontend (React)
1. Ejecutar `npm run build`
2. Servir archivos estáticos desde carpeta `dist/`
3. Configurar servidor web (Nginx/Apache) para SPA

### Opciones de Hosting
- **Backend**: Railway, Render, Heroku, DigitalOcean
- **Frontend**: Vercel, Netlify, GitHub Pages
- **Base de datos**: Railway PostgreSQL, Supabase, PlanetScale

## 🤝 Contribución

1. Fork el proyecto
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

## 👥 Autores

- **German** - *Desarrollo Full-stack* - [GitHub](https://github.com/tu-usuario)

## 📞 Soporte

Si tienes preguntas o problemas:
1. Revisa los [issues existentes](https://github.com/tu-usuario/requerimiento-umg/issues)
2. Crea un [nuevo issue](https://github.com/tu-usuario/requerimiento-umg/issues/new)
3. Contacta al equipo de desarrollo

---

⭐ **¡No olvides dar una estrella al proyecto si te fue útil!** ⭐