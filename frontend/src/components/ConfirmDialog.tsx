import { useState, type ReactNode } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField } from "@mui/material";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  /** When set, shows a text input (e.g. a cancellation reason or a password) and passes its value on confirm. */
  input?: { label: string; type?: string; required?: boolean; multiline?: boolean };
  onConfirm: (value: string) => void;
  onClose: () => void;
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const [value, setValue] = useState("");
  const disabled = props.busy || (props.input?.required === true && value.trim() === "");
  const close = () => {
    if (props.busy) return;
    setValue("");
    props.onClose();
  };
  return (
    <Dialog open={props.open} onClose={close} fullWidth maxWidth="xs" aria-labelledby="confirm-title">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabled) props.onConfirm(value);
        }}
      >
        <DialogTitle id="confirm-title">{props.title}</DialogTitle>
        <DialogContent>
          <DialogContentText component="div">{props.description}</DialogContentText>
          {props.input && (
            <TextField
              autoFocus
              margin="normal"
              label={props.input.label}
              type={props.input.type ?? "text"}
              multiline={props.input.multiline}
              minRows={props.input.multiline ? 2 : undefined}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required={props.input.required}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} disabled={props.busy}>
            Keep it
          </Button>
          <Button type="submit" variant="contained" color={props.destructive ? "error" : "primary"} disabled={disabled}>
            {props.busy ? "Working…" : props.confirmLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
