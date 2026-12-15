import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Button, Link, Stack, TextField } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { authApi } from "../../api/endpoints";
import { errorMessage } from "../../lib/errors";
import { emailField } from "../../lib/forms";
import { AuthCard } from "./AuthCard";

const schema = z.object({ email: emailField });
type Values = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError(null);
    try {
      const res = await authApi.forgotPassword(email);
      setSent(res.message);
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  return (
    <AuthCard title="Reset your password" subtitle="Enter the email you signed up with and we will send you a link to choose a new password.">
      {sent ? (
        <Stack spacing={2}>
          <Alert severity="success">{sent}</Alert>
          <Button component={RouterLink} to="/login" variant="contained">
            Back to sign in
          </Button>
        </Stack>
      ) : (
        <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
          {serverError && <Alert severity="error">{serverError}</Alert>}
          <TextField label="Email" type="email" autoComplete="email" autoFocus {...register("email")} error={!!formState.errors.email} helperText={formState.errors.email?.message} />
          <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? "Sending…" : "Send reset link"}
          </Button>
          <Link component={RouterLink} to="/login" variant="body2" sx={{ textAlign: "center" }}>
            Back to sign in
          </Link>
        </Stack>
      )}
    </AuthCard>
  );
}
