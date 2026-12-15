import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Button, Stack, TextField } from "@mui/material";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { authApi } from "../../api/endpoints";
import { useAuth } from "../../auth/useAuth";
import { errorMessage } from "../../lib/errors";
import { passwordField } from "../../lib/forms";
import { AuthCard } from "./AuthCard";

const schema = z
  .object({ password: passwordField, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
type Values = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { status, clear } = useAuth();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError(null);
    try {
      await authApi.resetPassword(token, password);
      // Every session was signed out by the reset; forget this one locally too.
      if (status === "authenticated") clear();
      setDone(true);
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  if (!token) {
    return (
      <AuthCard title="Reset link missing">
        <Stack spacing={2}>
          <Alert severity="warning">This page needs the link from your reset email. Request a new one if it has expired.</Alert>
          <Button component={RouterLink} to="/forgot-password" variant="contained">
            Request a new link
          </Button>
        </Stack>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      {done ? (
        <Stack spacing={2}>
          <Alert severity="success">Your password has been changed. Sign in with your new password.</Alert>
          <Button component={RouterLink} to="/login" variant="contained">
            Sign in
          </Button>
        </Stack>
      ) : (
        <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
          {serverError && (
            <Alert
              severity="error"
              action={
                <Button component={RouterLink} to="/forgot-password" color="inherit" size="small">
                  New link
                </Button>
              }
            >
              {serverError}
            </Alert>
          )}
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            autoFocus
            {...register("password")}
            error={!!formState.errors.password}
            helperText={formState.errors.password?.message ?? "At least 8 characters, with a letter and a number."}
          />
          <TextField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={!!formState.errors.confirmPassword}
            helperText={formState.errors.confirmPassword?.message}
          />
          <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? "Saving…" : "Save new password"}
          </Button>
        </Stack>
      )}
    </AuthCard>
  );
}
