
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

function GroupDetails() {
  const { groupId } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState(null);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Expense form state
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [splitType, setSplitType] = useState("equal");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [splitValues, setSplitValues] = useState({});

  // Fetch group, expenses, balances and logged-in user
  const fetchGroupDetails = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        expensesRes,
        balancesRes,
        groupsRes,
        userRes,
      ] = await Promise.all([
        api.get(`/api/expenses/${groupId}`),
        api.get(`/api/balances/${groupId}`),
        api.get("/api/groups"),
        api.get("/api/users/me"),
      ]);

      const currentGroup = groupsRes.data.find(
        (item) => item._id === groupId
      );

      if (!currentGroup) {
        throw new Error("Group not found or you are not a member.");
      }

      setGroup(currentGroup);
      setCurrentUserId(userRes.data.userId);
      setExpenses(expensesRes.data);
      setBalances(balancesRes.data);

      const memberIds = currentGroup.members.map((member) =>
        typeof member === "string" ? member : member._id
      );

      setSelectedMembers(memberIds);

      setSplitValues((previous) => {
        const updated = { ...previous };

        memberIds.forEach((id) => {
          if (!updated[id]) {
            updated[id] = {
              amount: "",
              percentage: "",
            };
          }
        });

        return updated;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load group details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupDetails();
  }, [groupId]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  };

  const formatAmount = (value) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Find a member's name from populated expense information
  const getMemberName = (userId, index = 0) => {
    if (userId === currentUserId) {
      return "You";
    }

    for (const expense of expenses) {
      if (expense.paidBy?._id === userId) {
        return expense.paidBy.name;
      }

      const participant = expense.splits?.find(
        (split) => split.user?._id === userId
      );

      if (participant?.user?.name) {
        return participant.user.name;
      }
    }

    return `Member ${index + 1}`;
  };

  const handleMemberToggle = (memberId) => {
    setSelectedMembers((previous) =>
      previous.includes(memberId)
        ? previous.filter((id) => id !== memberId)
        : [...previous, memberId]
    );
  };

  const handleSplitValueChange = (memberId, field, value) => {
    setSplitValues((previous) => ({
      ...previous,
      [memberId]: {
        ...previous[memberId],
        [field]: value,
      },
    }));
  };

  // Create an expense
  const handleCreateExpense = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (!description.trim()) {
      setError("Please enter an expense description.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid expense amount.");
      return;
    }

    if (selectedMembers.length === 0) {
      setError("Select at least one participant.");
      return;
    }

    let splits;

    if (splitType === "equal") {
      splits = selectedMembers;
    } else if (splitType === "exact") {
      splits = selectedMembers.map((id) => ({
        user: id,
        amount: Number(splitValues[id]?.amount),
      }));

      const totalSplit = splits.reduce(
        (sum, split) => sum + split.amount,
        0
      );

      if (
        splits.some(
          (split) =>
            !Number.isFinite(split.amount) || split.amount < 0
        ) ||
        Math.abs(totalSplit - numericAmount) > 0.005
      ) {
        setError("Exact split amounts must add up to the total expense.");
        return;
      }
    } else {
      splits = selectedMembers.map((id) => ({
        user: id,
        percentage: Number(splitValues[id]?.percentage),
      }));

      const totalPercentage = splits.reduce(
        (sum, split) => sum + split.percentage,
        0
      );

      if (
        splits.some(
          (split) =>
            !Number.isFinite(split.percentage) ||
            split.percentage < 0
        ) ||
        Math.abs(totalPercentage - 100) > 0.01
      ) {
        setError("Percentages must add up to exactly 100%.");
        return;
      }
    }

    try {
      setCreating(true);

      await api.post("/api/expenses/create", {
        description: description.trim(),
        amount: numericAmount,
        groupId,
        splitType,
        splits,
      });

      setDescription("");
      setAmount("");
      setSplitType("equal");

      await fetchGroupDetails();

      setSuccess("Expense added successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create expense. Please try again."
      );
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <p className="loading-message">Loading group details...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1 className="auth-logo">SplitSmart</h1>

        <button
          type="button"
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <main className="dashboard-content">
        <button
          type="button"
          className="back-button"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>

        <section className="dashboard-welcome">
          <h2>{group?.name || "Group Details"}</h2>
          <p>
            Manage expenses, track balances, and settle up.
          </p>
        </section>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="success-message" role="status">
            {success}
          </p>
        )}

        {/* ADD EXPENSE FORM */}
        <section className="dashboard-section">
          <h2>Add an Expense</h2>

          <form
            className="expense-form"
            onSubmit={handleCreateExpense}
          >
            <div className="form-field">
              <label htmlFor="expense-description">
                Description
              </label>
              <input
                id="expense-description"
                type="text"
                placeholder="e.g. Dinner, Groceries, Movie tickets"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="expense-amount">
                Total Amount (₹)
              </label>
              <input
                id="expense-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label>Paid by</label>
              <input
                type="text"
                value="You"
                disabled
              />
              <small>
                The logged-in user is automatically recorded as the payer.
              </small>
            </div>

            <div className="form-field">
              <label>Split Method</label>

              <select
                value={splitType}
                onChange={(e) => setSplitType(e.target.value)}
              >
                <option value="equal">Equal Split</option>
                <option value="exact">Exact Amounts</option>
                <option value="percentage">Percentage Split</option>
              </select>
            </div>

            <div className="form-field">
              <label>Participants</label>

              {group?.members?.map((member, index) => {
                const memberId =
                  typeof member === "string" ? member : member._id;

                return (
                  <label
                    className="participant-option"
                    key={memberId}
                  >
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(memberId)}
                      onChange={() => handleMemberToggle(memberId)}
                    />

                    {getMemberName(memberId, index)}
                  </label>
                );
              })}
            </div>

            {splitType !== "equal" && (
              <div className="form-field">
                <label>
                  {splitType === "exact"
                    ? "Individual Amounts (₹)"
                    : "Individual Percentages (%)"}
                </label>

                {group?.members
                  ?.filter((member) => {
                    const id =
                      typeof member === "string" ? member : member._id;

                    return selectedMembers.includes(id);
                  })
                  .map((member, index) => {
                    const memberId =
                      typeof member === "string" ? member : member._id;

                    return (
                      <div
                        className="split-input-row"
                        key={memberId}
                      >
                        <span>{getMemberName(memberId, index)}</span>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={
                            splitType === "exact"
                              ? "Amount"
                              : "Percentage"
                          }
                          value={
                            splitType === "exact"
                              ? splitValues[memberId]?.amount || ""
                              : splitValues[memberId]?.percentage || ""
                          }
                          onChange={(e) =>
                            handleSplitValueChange(
                              memberId,
                              splitType === "exact"
                                ? "amount"
                                : "percentage",
                              e.target.value
                            )
                          }
                          required
                        />
                      </div>
                    );
                  })}
              </div>
            )}

            <button type="submit" disabled={creating}>
              {creating ? "Adding Expense..." : "Add Expense"}
            </button>
          </form>
        </section>

        {/* EXPENSE HISTORY */}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Expenses</h2>
            <span>{expenses.length} expenses</span>
          </div>

          {expenses.length === 0 ? (
            <p className="empty-state">
              No expenses have been added to this group yet.
            </p>
          ) : (
            <div className="groups-list">
              {expenses.map((expense) => (
                <div className="group-card" key={expense._id}>
                  <h3>{expense.description}</h3>

                  <p>
                    Amount:{" "}
                    <strong>{formatAmount(expense.amount)}</strong>
                  </p>

                  <p>
                    Paid by: {expense.paidBy?.name || "Unknown"}
                  </p>

                  <p>Split type: {expense.splitType}</p>

                  <p className="group-date">
                    {formatDate(expense.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* NET BALANCES */}
        <section className="dashboard-section">
          <h2>Net Balances</h2>

          {balances &&
          Object.keys(balances.netBalances || {}).length > 0 ? (
            <div className="groups-list">
              {Object.entries(balances.netBalances).map(
                ([userId, value], index) => (
                  <div className="group-card" key={userId}>
                    <h3>{getMemberName(userId, index)}</h3>

                    <p>
                      Net balance:{" "}
                      <strong>
                        {formatAmount(Math.abs(value))}
                      </strong>
                    </p>

                    <p>
                      {value > 0
                        ? "Should receive money"
                        : value < 0
                        ? "Needs to pay"
                        : "Settled"}
                    </p>
                  </div>
                )
              )}
            </div>
          ) : (
            <p className="empty-state">
              No balance information available yet.
            </p>
          )}
        </section>

        {/* SUGGESTED SETTLEMENTS */}
        <section className="dashboard-section">
          <h2>Suggested Settlements</h2>

          {balances?.settlements?.length > 0 ? (
            <div className="groups-list">
              {balances.settlements.map((settlement, index) => (
                <div className="group-card" key={index}>
                  <h3>
                    {settlement.from.name} pays {settlement.to.name}
                  </h3>

                  <p>
                    Amount:{" "}
                    <strong>{formatAmount(settlement.amount)}</strong>
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              Everyone is settled up!
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

export default GroupDetails;
