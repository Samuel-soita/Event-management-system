import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Card, CardContent, Chip, Grid, Stack, TextField, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { usersApi } from "../api/endpoints";
import { useAuth } from "../auth/useAuth";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/Toast";
import { errorMessage } from "../lib/errors";
import { formatDate, ROLE_LABELS } from "../lib/format";
import { applyServerErrors, emailField, nameField, passwordField } from "../lib/forms";

const profileSchema = z.object({ name: nameField, email: emailField });
const passwordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: passwordField, confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export default function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <PageHeader title="Account settings" subtitle={<>Member since {formatDate(user.createdAt)} · <Chip size="small" label={ROLE_LABELS[user.role]} /></>} />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <ProfileCard />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <PasswordCard />
        </Grid>
        {user.role === "USER" && (
          <Grid size={12}>
            <Alert severity="info">
              Want to host events? Ask an administrator to make your account an organiser account. You can keep your tickets.
            </Alert>
          </Grid>
        )}
        <Grid size={12}>
          <DangerZone />
        </Grid>
      </Grid>
    </>
  );
}

function ProfileCard() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState, reset } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { name: user?.name ?? "", email: user?.email ?? "" },
  });
  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await usersApi.update(values);
      setUser(res.user);
      reset({ name: res.user.name, email: res.user.email });
      toast("Profile updated.");
    } catch (e) {
      if (!applyServerErrors(e, setError, ["name", "email"])) setServerError(errorMessage(e));
    }
  });
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="h6" component="h2" gutterBottom>
          Profile
        </Typography>
        <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
          {serverError && <Alert severity="error">{serverError}</Alert>}
          <TextField label="Full name" autoComplete="name" {...register("name")} error={!!formState.errors.name} helperText={formState.errors.name?.message} />
          <TextField label="Email" type="email" autoComplete="email" {...register("email")} error={!!formState.errors.email} helperText={formState.errors.email?.message} />
          <Button type="submit" variant="contained" disabled={formState.isSubmitting || !formState.isDirty} sx={{ alignSelf: "flex-start" }}>
            {formState.isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const { setToken } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const res = await usersApi.changePassword(values.currentPassword, values.newPassword);
      setToken(res.accessToken);
      reset();
      toast("Password changed. Other devices have been signed out.");
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="h6" component="h2" gutterBottom>
          Change password
        </Typography>
        <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
          {serverError && <Alert severity="error">{serverError}</Alert>}
          <TextField label="Current password" type="password" autoComplete="current-password" {...register("currentPassword")} error={!!formState.errors.currentPassword} helperText={formState.errors.currentPassword?.message} />
          <TextField label="New password" type="password" autoComplete="new-password" {...register("newPassword")} error={!!formState.errors.newPassword} helperText={formState.errors.newPassword?.message} />
          <TextField label="Confirm new password" type="password" autoComplete="new-password" {...register("confirmPassword")} error={!!formState.errors.confirmPassword} helperText={formState.errors.confirmPassword?.message} />
          <Button type="submit" variant="contained" disabled={formState.isSubmitting} sx={{ alignSelf: "flex-start" }}>
            {formState.isSubmitting ? "Saving…" : "Change password"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function DangerZone() {
  const { clear } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onConfirm = async (password: string) => {
    setBusy(true);
    setError(null);
    try {
      await usersApi.deleteAccount(password);
      setOpen(false);
      clear();
      qc.clear();
      toast("Your account has been deleted.", "info");
      navigate("/", { replace: true });
    } catch (e) {
      setOpen(false);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card sx={{ borderColor: "error.light" }}>
      <CardContent>
        <Typography variant="h6" component="h2" color="error" gutterBottom>
          Delete account
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Permanently delete your account, tickets and notifications. This cannot be undone.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Button color="error" variant="outlined" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </CardContent>
      <ConfirmDialog
        open={open}
        title="Delete your account?"
        description="Enter your password to confirm. All your tickets will be cancelled."
        confirmLabel="Delete account"
        destructive
        busy={busy}
        input={{ label: "Password", type: "password", required: true }}
        onConfirm={(pw) => void onConfirm(pw)}
        onClose={() => setOpen(false)}
      />
    </Card>
  );
}
