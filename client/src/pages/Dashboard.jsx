
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState("");

  const [memberEmail, setMemberEmail] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [searching, setSearching] = useState(false);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchMessage, setSearchMessage] = useState("");

  // Fetch groups when the dashboard loads
  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await api.get("/api/groups");
      setGroups(res.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your groups. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  // Search for a registered user by email
  const handleSearchMember = async (e) => {
    e.preventDefault();

    const email = memberEmail.trim().toLowerCase();

    if (!email) {
      setSearchMessage("Please enter an email address.");
      return;
    }

    try {
      setSearching(true);
      setSearchMessage("");
      setError("");

      const res = await api.get("/api/users/search", {
        params: { email },
      });

      const user = res.data.user;

      if (selectedMembers.some((member) => member._id === user._id)) {
        setSearchMessage("This member has already been added.");
        return;
      }

      setSelectedMembers((previous) => [...previous, user]);
      setMemberEmail("");
      setSearchMessage(`${user.name} added successfully.`);
    } catch (err) {
      setSearchMessage(
        err.response?.data?.message ||
        "Unable to search for this user. Please try again."
      );
    } finally {
      setSearching(false);
    }
  };

  // Remove a selected member
  const handleRemoveMember = (userId) => {
    setSelectedMembers((previous) =>
      previous.filter((member) => member._id !== userId)
    );
  };

  // Create a new group with selected members
  const handleCreateGroup = async () => {

    if (!groupName.trim()) {
      setError("Please enter a group name.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setSuccess("");
      setSearchMessage("");

      const res = await api.post("/api/groups/create", {
        name: groupName.trim(),
        members: selectedMembers.map((member) => member._id),
      });

      setGroups((previousGroups) => [
        res.data.group,
        ...previousGroups,
      ]);

      setGroupName("");
      setMemberEmail("");
      setSelectedMembers([]);
      setSuccess("Group created successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create group. Please try again."
      );
    } finally {
      setCreating(false);
    }
  };

  // Open the selected group's details page
  const handleOpenGroup = (groupId) => {
    navigate(`/groups/${groupId}`);
  };

  // Log out the current user
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/", { replace: true });
  };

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
        <section className="dashboard-welcome">
          <h2>Welcome to SplitSmart!</h2>
          <p>
            Manage your shared expenses and keep track of who owes whom.
          </p>
        </section>

        <section className="dashboard-section">
          <h2>Create a new group</h2>

          <div className="create-group-form">
            <input
              type="text"
              placeholder="Enter group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={60}
              required
            />

            <div className="member-search-section">
              <h3>Add members</h3>
              <p>
                Enter the email address of someone already registered
                with SplitSmart.
              </p>

              <form
                onSubmit={handleSearchMember}
                className="member-search-form"
              >
                <input
                  type="email"
                  placeholder="Enter member's email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                />

                <button type="submit" disabled={searching}>
                  {searching ? "Searching..." : "Add Member"}
                </button>
              </form>

              {searchMessage && (
                <p className="search-message" role="status">
                  {searchMessage}
                </p>
              )}

              {selectedMembers.length > 0 && (
                <div className="selected-members">
                  <h4>Selected members ({selectedMembers.length})</h4>

                  {selectedMembers.map((member) => (
                    <div className="selected-member" key={member._id}>
                      <div>
                        <strong>{member.name}</strong>
                        <p>{member.email}</p>
                      </div>

                      <button
                        type="button"
                        className="remove-member-button"
                        onClick={() => handleRemoveMember(member._id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCreateGroup}
              disabled={creating}
            >
              {creating ? "Creating..." : "Create Group"}
            </button>
          </div>

          {success && (
            <p className="success-message" role="status">
              {success}
            </p>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Your Groups</h2>
            <span>{groups.length} groups</span>
          </div>

          {loading ? (
            <p>Loading your groups...</p>
          ) : groups.length === 0 ? (
            <p className="empty-state">
              You haven't created or joined any groups yet.
              Create your first group above to get started.
            </p>
          ) : (
            <div className="groups-list">
              {groups.map((group) => (
                <div
                  className="group-card"
                  key={group._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenGroup(group._id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenGroup(group._id);
                    }
                  }}
                >
                  <h3>{group.name}</h3>

                  <p>{group.members?.length || 0} members</p>

                  <p className="group-date">
                    Created{" "}
                    {group.createdAt
                      ? new Date(group.createdAt).toLocaleDateString()
                      : "Recently"}
                  </p>

                  <span className="group-card-link">
                    View group →
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
