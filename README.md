# SplitSmart

**SplitSmart** is a MERN-stack expense-splitting application that helps users manage shared expenses, track balances, and calculate settlements within groups.

## Features

- **User Authentication:** Register and log in securely using JWT authentication and password hashing.
- **Group Management:** Create groups and add existing registered users using their email addresses.
- **Expense Tracking:** Add expenses within groups and maintain an expense history.
- **Flexible Expense Splitting:**
  - Equal splits
  - Exact amount splits
  - Percentage-based splits
- **Balance Calculation:** Automatically calculate how much each group member owes or is owed.
- **Settlement Suggestions:** Generate payment suggestions to simplify settling outstanding balances.

## Tech Stack

**Frontend**

- React.js
- React Router
- Axios
- CSS

**Backend**

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens (JWT)
- bcryptjs

## Project Structure

```text
SplitSmart/
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── pages/
│       ├── services/
│       ├── App.js
│       └── App.css
│
├── server/                 # Express backend
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.js
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/PrtmBsl/SplitSmart.git
cd SplitSmart
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend:

```bash
npm run dev
```

The backend runs on `http://localhost:5000` by default.

### 3. Set up the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
REACT_APP_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

The frontend runs on `http://localhost:3000` by default.

## Current Development Status

| Feature                            | Status      |
| ---------------------------------- | ----------- |
| Authentication                     | Implemented |
| Group creation                     | Implemented |
| Adding members by email            | Implemented |
| Expense creation                   | Implemented |
| Equal, exact and percentage splits | Implemented |
| Expense history                    | Implemented |
| Balance calculation                | Implemented |
| Settlement suggestions             | Implemented |
| Recording actual payments          | Planned     |
| Deployment                         | Planned     |

## Future Improvements

- Record full and partial settlement payments.
- Maintain settlement transaction history.
- Automatically update outstanding balances after payments.
- Improve UI responsiveness and user experience.
- Deploy the application for public access.

## License

This project is currently under development. License details will be added later.
