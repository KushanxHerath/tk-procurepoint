import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
    Check,
    Crown,
    Eye,
    EyeOff,
    KeyRound,
    LogOut,
    ShieldCheck,
    User as UserIcon,
    UserCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
    AVAILABLE_AVATARS,
    useAuthStore,
} from "../../stores/authStore";
import {
    changeMyPassword,
    updateMyProfile,
} from "../../services/userService";
import { showErrorToast, showSuccessToast } from "../../stores/toastStore";
import { formatDate } from "../../utility/formatting";
import "./Profile.css";

const USERNAME_REGEX = /^[a-z0-9.-]+$/;

function toDateInputString(isoStr?: string): string {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function Profile() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const updateUserInStore = useAuthStore((state) => state.updateUserInStore);
    const refreshProfile = useAuthStore((state) => state.refreshProfile);
    const logout = useAuthStore((state) => state.logout);

    const [firstName, setFirstName] = useState(user?.firstName || "");
    const [lastName, setLastName] = useState(user?.lastName || "");
    const [username, setUsername] = useState(user?.username || "");
    const [avatar, setAvatar] = useState(user?.avatar || "user.webp");
    const [memberSinceDate, setMemberSinceDate] = useState(() =>
        toDateInputString(user?.memberSince || user?.createdAt),
    );
    const [savingProfile, setSavingProfile] = useState(false);

    // Password change state
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showCurrentPw, setShowCurrentPw] = useState(false);
    const [showNewPw, setShowNewPw] = useState(false);
    const [showConfirmPw, setShowConfirmPw] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        refreshProfile();
    }, [refreshProfile]);

    useEffect(() => {
        if (user) {
            setFirstName(user.firstName || "");
            setLastName(user.lastName || "");
            setUsername(user.username || "");
            setAvatar(user.avatar || "user.webp");
            setMemberSinceDate(
                toDateInputString(user.memberSince || user.createdAt),
            );
        }
    }, [user]);

    const role = user?.role || "Cashier";
    const roleLower = role.toLowerCase();

    const isProfileDirty = useMemo(() => {
        if (!user) return false;
        const origMemberDate = toDateInputString(
            user.memberSince || user.createdAt,
        );
        return (
            firstName.trim() !== (user.firstName || "").trim() ||
            lastName.trim() !== (user.lastName || "").trim() ||
            username.trim().toLowerCase() !==
                (user.username || "").trim().toLowerCase() ||
            avatar !== (user.avatar || "user.webp") ||
            memberSinceDate !== origMemberDate
        );
    }, [user, firstName, lastName, username, avatar, memberSinceDate]);

    const handleResetProfile = () => {
        if (!user) return;
        setFirstName(user.firstName || "");
        setLastName(user.lastName || "");
        setUsername(user.username || "");
        setAvatar(user.avatar || "user.webp");
        setMemberSinceDate(
            toDateInputString(user.memberSince || user.createdAt),
        );
    };

    async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        const cleanUsername = username.trim().toLowerCase();

        if (!cleanFirst || !cleanLast) {
            showErrorToast("First name and last name are required.");
            return;
        }

        if (!cleanUsername || !USERNAME_REGEX.test(cleanUsername)) {
            showErrorToast(
                "Username can only contain lowercase letters (a-z), numbers (0-9), '-' and '.'.",
            );
            return;
        }

        setSavingProfile(true);
        try {
            const response = await updateMyProfile({
                firstName: cleanFirst,
                lastName: cleanLast,
                username: cleanUsername,
                avatar,
                ...(memberSinceDate ? { memberSince: memberSinceDate } : {}),
            });

            if (response?.data) {
                updateUserInStore({
                    firstName: response.data.firstName,
                    lastName: response.data.lastName,
                    username: response.data.username,
                    avatar: response.data.avatar || avatar,
                    memberSince: response.data.memberSince,
                    updatedAt: response.data.updatedAt,
                });
                showSuccessToast("Profile updated successfully.");
            }
        } catch (err: unknown) {
            let message = "Failed to update profile.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            showErrorToast(message);
        } finally {
            setSavingProfile(false);
        }
    }

    async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!currentPassword) {
            showErrorToast("Please enter your current password.");
            return;
        }

        if (!newPassword || newPassword.length < 4) {
            showErrorToast("New password must be at least 4 characters long.");
            return;
        }

        if (newPassword !== confirmPassword) {
            showErrorToast("New passwords do not match.");
            return;
        }

        setChangingPassword(true);
        try {
            await changeMyPassword({
                currentPassword,
                newPassword,
            });
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            showSuccessToast("Password updated successfully.");
        } catch (err: unknown) {
            let message = "Failed to change password.";
            if (axios.isAxiosError(err)) {
                message =
                    err.response?.data?.message || err.message || message;
            } else if (err instanceof Error) {
                message = err.message;
            }
            showErrorToast(message);
        } finally {
            setChangingPassword(false);
        }
    }

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const displayName =
        firstName.trim() || lastName.trim()
            ? `${firstName.trim()} ${lastName.trim()}`.trim()
            : username;

    return (
        <div className="profile-page">
            <div className="profile-grid">
                {/* LEFT COLUMN: AVATAR SHOWCASE & PICKER */}
                <div className="profile-card">
                    <div className="profile-card-header">
                        <span className="profile-card-title">
                            <UserIcon size={17} color="#fd6100" />
                            <span>Profile Avatar &amp; Role</span>
                        </span>
                    </div>

                    <div className="profile-card-body">
                        <div className="profile-hero">
                            <div
                                className={`profile-hero-avatar-ring profile-avatar-frame--${roleLower}`}
                            >
                                <img
                                    src={`/avatars/${avatar}`}
                                    alt={displayName}
                                    className="profile-hero-avatar-img"
                                    onError={(e) => {
                                        e.currentTarget.src =
                                            "/avatars/user.webp";
                                    }}
                                />
                                <span
                                    className={`profile-hero-badge profile-role-corner-badge--${roleLower}`}
                                >
                                    {role === "Owner" ? (
                                        <Crown size={15} strokeWidth={2.5} />
                                    ) : role === "Manager" ? (
                                        <ShieldCheck
                                            size={15}
                                            strokeWidth={2.4}
                                        />
                                    ) : (
                                        <UserCheck
                                            size={15}
                                            strokeWidth={2.4}
                                        />
                                    )}
                                </span>
                            </div>

                            <div className="profile-hero-name">
                                {displayName || "Staff Member"}
                            </div>
                            <div className="profile-hero-username mono">
                                @{username || "user"}
                            </div>

                            <div
                                className={`profile-role-pill profile-role-pill--${roleLower}`}
                            >
                                {role === "Owner" ? (
                                    <Crown size={13} />
                                ) : role === "Manager" ? (
                                    <ShieldCheck size={13} />
                                ) : (
                                    <UserCheck size={13} />
                                )}
                                <span>{role} Account</span>
                            </div>
                        </div>

                        <div className="avatar-picker-title">
                            <span>Choose Your Avatar</span>
                            <span
                                style={{
                                    fontSize: "11.5px",
                                    color: "#8b7d75",
                                    fontWeight: 500,
                                }}
                            >
                                12 presets
                            </span>
                        </div>

                        <div className="avatar-picker-grid">
                            {AVAILABLE_AVATARS.map((item) => {
                                const isSelected = avatar === item.file;
                                return (
                                    <button
                                        key={item.file}
                                        type="button"
                                        className={`avatar-option-btn${isSelected ? " selected" : ""}`}
                                        onClick={() => setAvatar(item.file)}
                                    >
                                        {isSelected && (
                                            <span className="avatar-selected-check">
                                                <Check
                                                    size={11}
                                                    strokeWidth={3}
                                                />
                                            </span>
                                        )}
                                        <img
                                            src={`/avatars/${item.file}`}
                                            alt={item.label}
                                        />
                                        <span className="avatar-option-label">
                                            {item.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="profile-logout-box">
                            <button
                                type="button"
                                className="btn danger profile-logout-btn"
                                onClick={handleLogout}
                            >
                                <LogOut size={16} />
                                <span>Log Out of Account</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN: PERSONAL DETAILS & PASSWORD */}
                <div className="profile-right-stack">
                    {/* Personal Details Card */}
                    <div className="profile-card">
                        <div className="profile-card-header">
                            <span className="profile-card-title">
                                <UserIcon size={17} color="#fd6100" />
                                <span>Account &amp; Personal Details</span>
                            </span>
                            {user?.updatedAt && (
                                <span
                                    style={{
                                        fontSize: "12px",
                                        color: "#8b7d75",
                                        fontWeight: 500,
                                    }}
                                >
                                    Last updated: {formatDate(user.updatedAt)}
                                </span>
                            )}
                        </div>

                        <div className="profile-card-body">
                            <form onSubmit={handleSaveProfile} noValidate>
                                <div className="profile-form-grid">
                                    <div className="profile-field">
                                        <label htmlFor="prof-first-name">
                                            First Name
                                        </label>
                                        <input
                                            id="prof-first-name"
                                            type="text"
                                            placeholder="Enter first name"
                                            value={firstName}
                                            onChange={(e) =>
                                                setFirstName(e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-last-name">
                                            Last Name
                                        </label>
                                        <input
                                            id="prof-last-name"
                                            type="text"
                                            placeholder="Enter last name"
                                            value={lastName}
                                            onChange={(e) =>
                                                setLastName(e.target.value)
                                            }
                                        />
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-username">
                                            Username
                                        </label>
                                        <input
                                            id="prof-username"
                                            className="mono"
                                            type="text"
                                            placeholder="e.g. kushan.herath"
                                            value={username}
                                            onChange={(e) =>
                                                setUsername(
                                                    e.target.value.toLowerCase(),
                                                )
                                            }
                                        />
                                        <span className="profile-field-hint">
                                            Allowed: lowercase a-z, 0-9,
                                            &ldquo;-&rdquo; and &ldquo;.&rdquo;
                                        </span>
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-role">
                                            Role (Non-editable)
                                        </label>
                                        <input
                                            id="prof-role"
                                            type="text"
                                            value={role}
                                            disabled
                                        />
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-member-since">
                                            Member Since
                                        </label>
                                        <input
                                            id="prof-member-since"
                                            type="date"
                                            value={memberSinceDate}
                                            onChange={(e) =>
                                                setMemberSinceDate(
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <span className="profile-field-hint">
                                            Staff join date at TK Hardware
                                        </span>
                                    </div>
                                </div>

                                <div className="profile-form-actions">
                                    <button
                                        type="button"
                                        className="btn bo"
                                        disabled={
                                            !isProfileDirty || savingProfile
                                        }
                                        onClick={handleResetProfile}
                                    >
                                        Discard Changes
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn orng"
                                        disabled={
                                            !isProfileDirty || savingProfile
                                        }
                                    >
                                        {savingProfile
                                            ? "Saving..."
                                            : "Save Profile"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    {/* Change Password Card */}
                    <div className="profile-card">
                        <div className="profile-card-header">
                            <span className="profile-card-title">
                                <KeyRound size={17} color="#fd6100" />
                                <span>Change Password</span>
                            </span>
                        </div>

                        <div className="profile-card-body">
                            <form onSubmit={handleChangePassword} noValidate>
                                <div className="profile-form-grid">
                                    <div className="profile-field profile-field--full">
                                        <label htmlFor="prof-current-pw">
                                            Current Password
                                        </label>
                                        <div className="profile-password-input-wrap">
                                            <input
                                                id="prof-current-pw"
                                                type={
                                                    showCurrentPw
                                                        ? "text"
                                                        : "password"
                                                }
                                                autoComplete="current-password"
                                                placeholder="Enter your current password"
                                                value={currentPassword}
                                                onChange={(e) =>
                                                    setCurrentPassword(
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <button
                                                type="button"
                                                className="profile-pw-toggle"
                                                aria-label="Toggle current password visibility"
                                                onClick={() =>
                                                    setShowCurrentPw(
                                                        (prev) => !prev,
                                                    )
                                                }
                                            >
                                                {showCurrentPw ? (
                                                    <EyeOff size={16} />
                                                ) : (
                                                    <Eye size={16} />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-new-pw">
                                            New Password
                                        </label>
                                        <div className="profile-password-input-wrap">
                                            <input
                                                id="prof-new-pw"
                                                type={
                                                    showNewPw
                                                        ? "text"
                                                        : "password"
                                                }
                                                autoComplete="new-password"
                                                placeholder="Enter new password"
                                                value={newPassword}
                                                onChange={(e) =>
                                                    setNewPassword(
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <button
                                                type="button"
                                                className="profile-pw-toggle"
                                                aria-label="Toggle new password visibility"
                                                onClick={() =>
                                                    setShowNewPw(
                                                        (prev) => !prev,
                                                    )
                                                }
                                            >
                                                {showNewPw ? (
                                                    <EyeOff size={16} />
                                                ) : (
                                                    <Eye size={16} />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="profile-field">
                                        <label htmlFor="prof-confirm-pw">
                                            Confirm New Password
                                        </label>
                                        <div className="profile-password-input-wrap">
                                            <input
                                                id="prof-confirm-pw"
                                                type={
                                                    showConfirmPw
                                                        ? "text"
                                                        : "password"
                                                }
                                                autoComplete="new-password"
                                                placeholder="Re-enter new password"
                                                value={confirmPassword}
                                                onChange={(e) =>
                                                    setConfirmPassword(
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <button
                                                type="button"
                                                className="profile-pw-toggle"
                                                aria-label="Toggle confirm password visibility"
                                                onClick={() =>
                                                    setShowConfirmPw(
                                                        (prev) => !prev,
                                                    )
                                                }
                                            >
                                                {showConfirmPw ? (
                                                    <EyeOff size={16} />
                                                ) : (
                                                    <Eye size={16} />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="profile-form-actions">
                                    <button
                                        type="submit"
                                        className="btn orng"
                                        disabled={
                                            changingPassword ||
                                            (!currentPassword &&
                                                !newPassword &&
                                                !confirmPassword)
                                        }
                                    >
                                        {changingPassword
                                            ? "Updating Password..."
                                            : "Update Password"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Profile;
