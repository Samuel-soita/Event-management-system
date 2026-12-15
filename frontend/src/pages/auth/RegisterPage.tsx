import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Button, FormControl, FormControlLabel, FormLabel, Link, Radio, RadioGroup, Stack, TextField, Typography } from "@mui/material";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { applyServerErrors, emailField, nameField, passwordField } from "../../lib/forms";
import { safeNext } from "../../lib/safeNext";
import { AuthCard } from "./AuthCard";

const schema = z
  .object({
    name: nameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
    accountType: z.enum(["USER", "ORGANIZER"]),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const wantsToOrganise = params.get("type") === "organizer";
  const { register, handleSubmit, control, setError, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", accountType: wantsToOrganise ? "ORGANIZER" : "USER" },
  });

  const onSubmit = handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    setServerError(null);
    try {
      const user = await signUp(values);
      toast(`Welcome to EventHub, ${user.name.split(" ")[0]}!`);
      const next = safeNext(params.get("next"));
      navigate(next === "/" && user.role === "ORGANIZER" ? "/organizer" : next, { replace: true });
    } catch (e) {
      if (!applyServerErrors(e, setError, ["name", "email", "password"])) setServerError(errorMessage(e));
    }
  });

  return (
    <AuthCard title="Create your account" subtitle="Get tickets in seconds, or start hosting your own events.">
      <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
        {serverError && <Alert severity="error">{serverError}</Alert>}
        <TextField label="Full name" autoComplete="name" autoFocus {...register("name")} error={!!formState.errors.name} helperText={formState.errors.name?.message} />
        <TextField label="Email" type="email" autoComplete="email" {...register("email")} error={!!formState.errors.email} helperText={formState.errors.email?.message} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
          error={!!formState.errors.password}
          helperText={formState.errors.password?.message ?? "At least 8 characters, with a letter and a number."}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...register("confirmPassword")}
          error={!!formState.errors.confirmPassword}
          helperText={formState.errors.confirmPassword?.message}
        />
        <FormControl>
          <FormLabel id="account-type">I want to</FormLabel>
          <Controller
            name="accountType"
            control={control}
            render={({ field }) => (
              <RadioGroup row aria-labelledby="account-type" {...field}>
                <FormControlLabel value="USER" control={<Radio />} label="Attend events" />
                <FormControlLabel value="ORGANIZER" control={<Radio />} label="Organise events" />
              </RadioGroup>
            )}
          />
        </FormControl>
        <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
        <Typography variant="body2" sx={{ textAlign: "center" }}>
          Already have an account?{" "}
          <Link component={RouterLink} to={`/login${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`}>
            Sign in
          </Link>
        </Typography>
      </Stack>
    </AuthCard>
  );
}
