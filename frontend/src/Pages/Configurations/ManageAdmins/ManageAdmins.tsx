import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import Select from "react-select";
import axios from "axios";
import {
    Crown,
    Search,
    ShieldCheck,
    UserCheck,
    X,
} from "lucide-react";
import ButtonList from "../../../Layouts/ButtonList/ButtonList";
import {
    TableHeader,
    type Column,
} from "../../../Components/TableHeader/TableHeader";
import RefreshButton from "../../../Components/RefreshButton/RefreshButton";
import DeleteButton from "../../../Components/DeleteButton/DeleteButton";
import { useAuthStore, type UserRole } from "../../../stores/authStore";
import {
    createSingleUser,
    deleteSingleUserById,
    getAllUsers,
} from "../../../services/userService";
import type { User } from "../../../types/types";
import { formatDate, formatRowNumber } from "../../../utility/formatting";
import { createUnifiedSelectStyles } from "../../../utility/selectStyles";
import { showErrorToast, showSuccessToast } from "../../../stores/toastStore";
import "./ManageAdmins.css";

const USERNAME_REGEX = /^[a-z0-9.-]+$/;

interface RoleOption {
    value: UserRole;
    label: string;
}

const ROLE_OPTIONS: RoleOption[] = [
    { value: "Cashier", label: "Cashier" },
    { value: "Manager", label: "Manager" },
    { value: "Owner", label: "Owner" },
];

const roleSelectStyles = createUnifiedSelectStyles<RoleOption>({
    width: "100%",
});

function AddUserModal({
    onClose,
    onCreated,
}: {
    onClose: () => void;
    onCreated: () => void;
}) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [username, setUsername] = useState("");
    const [role, setRole] = useState<UserRole>("Cashier");
    const [memberSince, setMemberSince] = useState(() =>
        new Date().toISOString().slice(0, 10),
    );
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [errors, setErrors] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const newErrors: string[] = [];
        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        const cleanUsername = username.trim().toLowerCase();

        if (!cleanFirst) newErrors.push("First name is required.");
        if (!cleanLast) newErrors.push("Last name is required.");
        if (!cleanUsername) {
            newErrors.push("Username is required.");
        } else if (!USERNAME_REGEX.test(cleanUsername)) {
            newErrors.push(
                "Username can only contain a-z, 0-9, '-' and '.'.",
            );
        }

        if (!password || password.length < 4) {
            newErrors.push("Password must be at least 4 characters long.");
        } else if (password !== confirmPassword) {
            newErrors.push("Passwords do not match.");
        }

        setErrors(newErrors);
        if (newErrors.length > 0) return;

        setSubmitting(true);
        try {
            await createSingleUser({
                firstName: cleanFirst,
                lastName: cleanLast,
                username: cleanUsername,
                role,
                password,
                avatar: "user.webp",
                memberSince,
            });
            showSuccessToast(`User @${cleanUsername} created successfully.`);
            onCreated();
            onClose();
        } catch (err: unknown) {
            let message = "Failed to create user.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            setErrors([message]);
            setSubmitting(false);
        }
    }

    const selectedRoleOption =
        ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[0];

    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal edit"
                style={{ width: "430px" }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-user-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="add-user-modal-title">Add Staff / Admin User</h3>
                </div>

                <div className="div-form modal">
                    <form onSubmit={handleSubmit} noValidate>
                        <div className="div-formgroup inputs">
                            <div
                                style={{
                                    display: "flex",
                                    columnGap: "10px",
                                }}
                            >
                                <div className="div-input">
                                    <label htmlFor="au-first-name">
                                        First Name:
                                    </label>
                                    <input
                                        id="au-first-name"
                                        type="text"
                                        value={firstName}
                                        onChange={(e) =>
                                            setFirstName(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="au-last-name">
                                        Last Name:
                                    </label>
                                    <input
                                        id="au-last-name"
                                        type="text"
                                        value={lastName}
                                        onChange={(e) =>
                                            setLastName(e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            <div className="div-input">
                                <label htmlFor="au-username">Username:</label>
                                <input
                                    id="au-username"
                                    className="mono"
                                    type="text"
                                    placeholder="e.g. kasun.perera"
                                    value={username}
                                    onChange={(e) =>
                                        setUsername(
                                            e.target.value.toLowerCase(),
                                        )
                                    }
                                />
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    columnGap: "10px",
                                }}
                            >
                                <div className="div-input">
                                    <label>Role:</label>
                                    <Select<RoleOption, false>
                                        styles={roleSelectStyles}
                                        options={ROLE_OPTIONS}
                                        value={selectedRoleOption}
                                        isSearchable={false}
                                        isClearable={false}
                                        onChange={(opt) => {
                                            if (opt) setRole(opt.value);
                                        }}
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="au-member-since">
                                        Member Since:
                                    </label>
                                    <input
                                        id="au-member-since"
                                        type="date"
                                        style={{ height: "38px" }}
                                        value={memberSince}
                                        onChange={(e) =>
                                            setMemberSince(e.target.value)
                                        }
                                    />
                                </div>
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    columnGap: "10px",
                                }}
                            >
                                <div className="div-input">
                                    <label htmlFor="au-password">
                                        Password:
                                    </label>
                                    <input
                                        id="au-password"
                                        type="password"
                                        autoComplete="new-password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                    />
                                </div>

                                <div className="div-input">
                                    <label htmlFor="au-confirm-password">
                                        Confirm Password:
                                    </label>
                                    <input
                                        id="au-confirm-password"
                                        type="password"
                                        autoComplete="new-password"
                                        value={confirmPassword}
                                        onChange={(e) =>
                                            setConfirmPassword(e.target.value)
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {errors.map((err) => (
                                <p key={err} role="alert">
                                    &#8226; {err}
                                </p>
                            ))}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                disabled={submitting}
                                onClick={onClose}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn orng"
                                disabled={submitting}
                            >
                                {submitting ? "Adding..." : "Add User"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function DeleteUserModal({
    targetUser,
    onClose,
    onDeleted,
}: {
    targetUser: User;
    onClose: () => void;
    onDeleted: () => void;
}) {
    const [authPassword, setAuthPassword] = useState("");
    const [errors, setErrors] = useState<string[]>([]);
    const [deleting, setDeleting] = useState(false);

    const targetId = targetUser._id || targetUser.id || "";
    const fullName =
        `${targetUser.firstName || ""} ${targetUser.lastName || ""}`.trim() ||
        targetUser.username;

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!authPassword) {
            setErrors(["Owner password is required to confirm deletion."]);
            return;
        }

        setDeleting(true);
        try {
            await deleteSingleUserById(targetId, authPassword);
            showSuccessToast(`User ${fullName} removed.`);
            onDeleted();
            onClose();
        } catch (err: unknown) {
            let message = "Failed to delete user.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            setErrors([message]);
            setDeleting(false);
        }
    }

    return (
        <div className="modal overlay" onClick={onClose}>
            <div
                className="container-modal delete delete-item-danger"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-user-modal-title"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="div-header">
                    <h3 id="delete-user-modal-title">
                        Are You Sure You Want to Delete This User?
                    </h3>
                    <p>
                        {fullName} (@{targetUser.username}) &bull;{" "}
                        {targetUser.role}
                    </p>
                </div>

                <div className="delete-item-body">
                    <form onSubmit={handleSubmit} noValidate>
                        <div className="delete-item-cred-section">
                            <span className="delete-item-cred-title">
                                Confirm with your Owner password to proceed
                            </span>
                            <div
                                className="div-input"
                                style={{ marginBottom: 0 }}
                            >
                                <label htmlFor="del-user-owner-pw">
                                    Owner Password:
                                </label>
                                <input
                                    id="del-user-owner-pw"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="Enter your Owner password"
                                    value={authPassword}
                                    disabled={deleting}
                                    onChange={(e) =>
                                        setAuthPassword(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div
                            className="div-formgroup errors"
                            aria-live="polite"
                        >
                            {errors.map((err) => (
                                <p key={err} role="alert">
                                    &#8226; {err}
                                </p>
                            ))}
                        </div>

                        <div className="div-formgroup actions">
                            <button
                                type="button"
                                className="btn"
                                disabled={deleting}
                                onClick={onClose}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn danger"
                                disabled={deleting}
                            >
                                {deleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

function ManageAdmins() {
    const currentUser = useAuthStore((state) => state.user);
    const isOwner = currentUser?.role === "Owner";

    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);

    const fetchUsers = useCallback(async () => {
        if (!isOwner) return;
        setLoading(true);
        try {
            const res = await getAllUsers();
            setUsers(res.data || []);
        } catch {
            showErrorToast("Failed to load users.");
        } finally {
            setLoading(false);
        }
    }, [isOwner]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;
        return users.filter((u) => {
            const full =
                `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
            return (
                full.includes(q) ||
                (u.username || "").toLowerCase().includes(q) ||
                (u.role || "").toLowerCase().includes(q)
            );
        });
    }, [users, searchQuery]);

    // Authorization guard for /configurations/manage-admins and /configurations/manage-staff
    if (!isOwner) {
        return <Navigate to="/configurations/printing-config" replace />;
    }

    const columns: Column[] = [
        { colName: "No.", width: "65px", flex: 0, alignment: "al" },
        { colName: "Staff Member", width: "", flex: 1, alignment: "al" },
        { colName: "Username", width: "200px", flex: 0, alignment: "al" },
        { colName: "Role", width: "145px", flex: 0, alignment: "ac" },
        { colName: "Member Since", width: "190px", flex: 0, alignment: "ac" },
        { colName: "Delete", width: "110px", flex: 0, alignment: "ac" },
    ];

    return (
        <>
            {showAddModal && (
                <AddUserModal
                    onClose={() => setShowAddModal(false)}
                    onCreated={fetchUsers}
                />
            )}

            {userToDelete && (
                <DeleteUserModal
                    targetUser={userToDelete}
                    onClose={() => setUserToDelete(null)}
                    onDeleted={fetchUsers}
                />
            )}

            <ButtonList>
                <button
                    type="button"
                    className="btn orng"
                    onClick={() => setShowAddModal(true)}
                >
                    + Add User
                </button>

                <div style={{ flexGrow: 1 }} />

                <div className="page-search-wrapper">
                    <span className="page-search-icon">
                        <Search size={16} />
                    </span>
                    <input
                        type="text"
                        className="page-search-input"
                        placeholder="Search staff by name, username, or role..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="page-search-clear"
                            aria-label="Clear search"
                            onClick={() => setSearchQuery("")}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div style={{ flexGrow: 1 }} />

                <RefreshButton
                    disabled={loading}
                    onClickHandler={fetchUsers}
                />
            </ButtonList>

            <div className="container-table">
                <TableHeader columns={columns} />

                {loading ? (
                    <div className="table-empty-state">
                        Loading staff accounts...
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="table-empty-state">No result found</div>
                ) : (
                    filteredUsers.map((u, idx) => {
                        const uid = u._id || u.id || String(idx);
                        const isSelf =
                            String(uid) === String(currentUser?.id);
                        const fullName =
                            `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
                            u.username;
                        const roleLower = (u.role || "Cashier").toLowerCase();

                        return (
                            <div key={uid} className="container-tr">
                                <div
                                    className="row al mono"
                                    style={{ width: "65px", flexGrow: 0 }}
                                >
                                    {formatRowNumber(idx + 1)}
                                </div>

                                <div
                                    className="row al"
                                    style={{ flexGrow: 1 }}
                                >
                                    <div className="ma-user-cell">
                                        <img
                                            src={`/avatars/${u.avatar || "user.webp"}`}
                                            alt={fullName}
                                            className={`ma-user-avatar ma-user-avatar--${roleLower}`}
                                            onError={(e) => {
                                                e.currentTarget.src =
                                                    "/avatars/user.webp";
                                            }}
                                        />
                                        <span className="ma-user-name">
                                            {fullName}
                                        </span>
                                        {isSelf && (
                                            <span className="ma-you-tag">
                                                You
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div
                                    className="row al mono"
                                    style={{ width: "200px", flexGrow: 0 }}
                                >
                                    @{u.username}
                                </div>

                                <div
                                    className="row ac"
                                    style={{ width: "145px", flexGrow: 0 }}
                                >
                                    <span
                                        className={`ma-role-badge ma-role-badge--${roleLower}`}
                                    >
                                        {u.role === "Owner" ? (
                                            <Crown size={12} />
                                        ) : u.role === "Manager" ? (
                                            <ShieldCheck size={12} />
                                        ) : (
                                            <UserCheck size={12} />
                                        )}
                                        <span>{u.role}</span>
                                    </span>
                                </div>

                                <div
                                    className="row ac"
                                    style={{ width: "190px", flexGrow: 0 }}
                                >
                                    {formatDate(
                                        u.memberSince || u.createdAt || "",
                                    )}
                                </div>

                                <div
                                    className="row ac"
                                    style={{ width: "110px", flexGrow: 0 }}
                                >
                                    {!isSelf ? (
                                        <DeleteButton
                                            onClickFunction={() =>
                                                setUserToDelete(u)
                                            }
                                        />
                                    ) : (
                                        <span
                                            style={{
                                                fontSize: "12px",
                                                color: "#a89f97",
                                            }}
                                        >
                                            —
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="table-footer-bar">
                <div className="table-records-count">
                    {filteredUsers.length}{" "}
                    {filteredUsers.length === 1 ? "user" : "users"} found
                </div>
            </div>
        </>
    );
}

export default ManageAdmins;
