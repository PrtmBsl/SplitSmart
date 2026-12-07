# SplitSmart

**A MERN-based expense-sharing application that makes managing shared expenses simple and transparent.**

SplitSmart helps groups of friends, roommates, and other communities manage shared expenses, track outstanding balances, and record payments between members.

## Features

### 1. User Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes.

### 2. Group Management
- Create expense-sharing groups.
- Add existing registered users to groups using their email addresses.
- View groups you have created or joined.
- Manage expenses within individual groups.

### 3. Expense Management
- Add expenses to a group.
- Select who paid for an expense.
- Split expenses among selected group members.
- Supports three splitting methods:
  - **Equal Split:** Divides the expense equally among selected members.
  - **Exact Split:** Allows specifying the exact amount owed by each member.
  - **Percentage Split:** Divides the expense according to custom percentages.
- View the expense history of a group.

### 4. Balance Calculation
- Automatically calculates each member's net balance.
- Accounts for both recorded expenses and settlements.
- Identifies who owes money and who should receive money.
- Generates suggested settlements to simplify repayments and minimize the number of transactions.

### 5. Settlement Tracking
- Record payments between group members.
- Validate payments against outstanding balances.
- Prevent payments between non-members or payments exceeding the outstanding amount.
- View the payment history, including payer, recipient, amount, date, and recording user.
- Automatically update group balances after a payment is recorded.

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| API Communication | Axios |
| Development Tools | Git, GitHub, npm |

## Project Structure

```text
SplitSmart/
│
├── client/
│   ├── public/
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   └── GroupDetails.jsx
│       ├── services/
│       │   └── api.js
│       ├── App.js
│       ├── App.css
│       └── index.js
│
├── server/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── groupController.js
│   │   ├── expenseController.js
│   │   ├── balanceController.js
│   │   └── settlementController.js
│   ├── middleware/
│   ├── models/
│   │   ├── User.js
│   │   ├── Group.js
│   │   ├── Expense.js
│   │   └── Settlement.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── groupRoutes.js
│   │   ├── userRoutes.js
│   │   ├── expenseRoutes.js
│   │   ├── balanceRoutes.js
│   │   └── settlementRoutes.js
│   ├── server.js
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/PrtmBsl/SplitSmart.git
cd SplitSmart
```

### 2. Set Up the Backend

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

The backend will run at:

```text
http://localhost:5000
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd client
npm install
npm start
```

The React application will run at:

```text
http://localhost:3000
```

## Application Workflow

1. Register an account or log in.
2. Create a group.
3. Add other registered users using their email addresses.
4. Open a group and record shared expenses.
5. Choose the participants and splitting method for each expense.
6. View the automatically calculated balances.
7. Record repayments between members.
8. Track payment history and updated balances.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/groups` | Fetch user's groups |
| POST | `/api/groups/create` | Create a group |
| GET | `/api/users/search` | Search for a registered user |
| GET | `/api/users/me` | Get current user |
| POST | `/api/expenses/create` | Create an expense |
| GET | `/api/expenses/:groupId` | Fetch group expenses |
| GET | `/api/balances/:groupId` | Calculate group balances |
| POST | `/api/settlements/:groupId` | Record a payment |
| GET | `/api/settlements/:groupId` | Fetch payment history |

Protected endpoints require JWT authentication.

## Future Improvements

- Transaction-safe settlement recording and concurrency handling.
- Deployment and production configuration.
- Improved expense analytics and visualizations.
- Enhanced user experience and responsive design.

## Author

**Pratham**

[GitHub – PrtmBsl](https://github.com/PrtmBsl)

---

*SplitSmart — Making shared expenses easier to manage.*
