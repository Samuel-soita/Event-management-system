import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Button, Link, Stack, TextField, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { emailField } from "../../lib/forms";
import { safeNext } from "../../lib/safeNext";
import { AuthCard } from "./AuthCard";

const schema = z.object({ email: emailField, password: z.string().min(1, "Password is required") });
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const user = await login(values.email, values.password);
      toast(`Welcome back, ${user.name.split(" ")[0]}!`);
      navigate(next, { replace: true });
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  return (
    <AuthCard title="Sign in" subtitle="Welcome back. Sign in to manage your tickets and events.">
      <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
        {serverError && <Alert severity="error">{serverError}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          {...register("email")}
          error={!!formState.errors.email}
          helperText={formState.errors.email?.message}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          {...register("password")}
          error={!!formState.errors.password}
          helperText={formState.errors.password?.message}
        />
        <Link component={RouterLink} to="/forgot-password" variant="body2" sx={{ alignSelf: "flex-end" }}>
          Forgot your password?
        </Link>
        <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
        <Typography variant="body2" sx={{ textAlign: "center" }}>
          New to EventHub?{" "}
          <Link component={RouterLink} to={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}>
            Create an account
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
