# MedSure - Medicine Reminder & Health Companion

MedSure is a beautiful, responsive, and modern React web application designed to help users manage their medications, trace schedules, log medication history, and receive Browser Notifications when it is time to take pills.

## 🚀 Features

- **🔒 Mock Authentication**: Minimal login screen (Name and Email) using React Context to persist user sessions in memory.
- **📊 Interactive Dashboard**:
  - Track medications due today.
  - Log status of each medicine as **Taken** or **Skipped**.
  - Visual status progress bar indicating today's completion rate.
- **📅 Interactive Calendar View**: Check upcoming / past medication schedules by selecting custom calendar dates.
- **💊 Medication Management**: Add, edit, or delete medications specifying:
  - Medicine Name & Dosage.
  - Frequencies: *Daily*, *Weekly*, or *Biweekly*.
  - Start Date & Alert Time.
- **🔔 Native Browser Notifications**: Prompts permissions on load and triggers HTML5 desktop notification alerts exactly on scheduled timings using custom hook scheduler.
- **💾 LocalStorage Persistence**: Automatically saves medication configurations and daily action logs directly on the browser.
- **🎨 Premium Responsive UI**: Fully responsive Tailwind CSS layout with a sleek navigation sidebar for desktop and mobile viewports, plus micro-animations and custom HSL colors.

---

## 🛠️ Tech Stack

- **Language**: [JavaScript (ES6+)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
- **Framework**: [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Build Tool**: Vite (under ESM specification)

---

## 📂 Project Structure

```text
Medicine-Reminder app/
├── src/
│   ├── context/
│   │   ├── AuthContext.jsx      # Handles login session and auth state
│   │   └── MedicineContext.jsx  # Manages CRUD, logs history, and date filtering
│   ├── features/
│   │   ├── AddMedicineForm.jsx  # Add & edit modal UI
│   │   ├── CalendarView.jsx    # Monthly/date schedule viewer
│   │   ├── Dashboard.jsx        # Today's medicines status and progress bar
│   │   ├── LoginPage.jsx        # Login panel layout
│   │   └── MedicineDetailsModal.jsx # Details overlay for individual drugs
│   ├── hooks/
│   │   └── useMedicineNotifications.js # Interval timer scheduler for alerts
│   ├── utils/
│   │   ├── dateUtils.js         # Date calculation helpers
│   │   └── NotificationManager.js # Native Web notifications API wrapper
│   ├── App.jsx                  # Root assembly and routing
│   ├── main.jsx                 # Vite application entrypoint
│   └── index.css                # Tailwind imports and theme overrides
├── medIcon-Photoroom.png        # Application icon image asset
├── tailwind.config.js           # Theme and customized font setup
└── package.json                 # Dependency versioning and scripts
```

---

## ⚙️ Setup & Installation

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) installed (v18 or higher is recommended) along with `npm`.

### Installation Steps

1. **Navigate to the Project Directory**:
   ```bash
   cd medicine-reminder
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```
   *The application will boot up at [http://localhost:5173](http://localhost:5173).*

4. **Build for Production**:
   ```bash
   npm run build
   ```
   *Compiles lightweight production bundles inside the `dist/` directory.*

5. **Preview Production Build**:
   ```bash
   npm run preview
   ```
   *Spins up a local host server to test the production build.*

---

## 🔒 License

This project is open-source and available under the MIT License.
