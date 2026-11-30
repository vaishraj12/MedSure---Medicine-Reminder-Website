
# MedSure – Medicine Reminder & Health Companion

MedSure is a full-stack medicine reminder application that helps users manage their medication schedules, record daily doses, monitor medication progress, and interact with an AI-powered assistant.

## Features

- **User Authentication:** Register and log in securely.
- **Medicine Management:** Add, edit, and delete medicines, with support for bulk entry.
- **Medication Schedules:** Configure dosage and schedule details for medicines.
- **Daily Dose Tracking:** View scheduled medicines and record doses as taken or skipped.
- **Progress Monitoring:** Review medication progress and previous dose records.
- **AI Assistant:** Ask medication-related questions through an assistant powered by a locally hosted language model.

## Screenshots

### Dashboard
![MedSure Dashboard](screenshots/Dashboard.png)
![Dashboard with Chat Bot](screenshots/Dashboard-with-chat-bot.png)

### Add Medicine
![Add Medicine](screenshots/Add-Medicine-Button.png)
![Add Single Medicine](screenshots/Add-single-medicine.png)
![Add List of Medicines](screenshots/Add-list-of-medicine.png)

### Progress and History
![Medication Progress](screenshots/progress-page.png)
![Progress](screenshots/progress-page-extended.png)

### Calendar
![Calendar](screenshots/Calender-page.png)
![Calendar page](screenshots/Calender-page-extended.png)

### AI Assistant
![AI Assistant](screenshots/Assistant-page.png)

## Project Demo

[▶ Watch MedSure Demo](https://youtu.be/sqzKb6iMqPw)

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, Vite |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MySQL, MySQL2 |
| Authentication | JWT, bcryptjs |
| AI Integration | Ollama, OpenAI-compatible API |

## Project Structure

```text
Medicine-Reminder/
├── client/
│   ├── src/
│   │   ├── context/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── utils
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
|   ├── dev_log.txt   
|   ├── eslint.config.js
|   ├── index.html
|   ├── medIcon-Photoroom.png
|   ├── package-lock.json
|   ├── package.json
|   ├── postcss.config.js
|   ├── tailwind.config.js
|   ├── vercel.json
│   └── vite.config.js
│
├──screenshots
|
├── server/
│   ├── src/
│   │   ├── ai/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── db.js
│   │   ├── doses.js
│   │   ├── index.js
│   │   └── schedule.js
│   ├── test/
│   ├── package-lock.json
│   └── package.json
│
├── README.md
└── package.json
```

## Application Architecture

The following diagram provides a high-level overview of the application's architecture.

```mermaid
flowchart TD
    A[React Frontend] -->|HTTP Requests| B[Express.js Backend]
    B --> C[(MySQL Database)]
    B --> D[Ollama Local LLM]
```

## Run Locally

### Prerequisites

- Node.js and npm
- MySQL Server
- Ollama

### 1. Clone the Repository

```bash
git clone https://github.com/vaishraj12/Medicine-Reminder.git
cd Medicine-Reminder
```

### 2. Install Dependencies

For the frontend:

```bash
cd client
npm install
```

For the backend, open a separate terminal:

```bash
cd server
npm install
```

### 3. Configure the Application

Create a `.env` file inside the `server` directory and configure your local MySQL connection details and Ollama settings using the environment variable names expected by the backend.

Never commit your `.env` file, database passwords, API keys, or other sensitive credentials to GitHub.

### 4. Prepare the Database and AI Model

- Create the MySQL database and required tables.
- Make sure your MySQL server is running.
- Make sure Ollama is running and the configured language model is available locally.

### 5. Start the Application

Start the backend from the `server` directory:

```bash
npm run dev
```

Start the frontend from the `client` directory in another terminal:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Developer

**Vaishnavi Singh**

GitHub: [@vaishraj12](https://github.com/vaishraj12)

---

*MedSure is an educational software project and is not a substitute for professional medical advice, diagnosis, or treatment.*
