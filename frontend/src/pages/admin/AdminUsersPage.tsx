import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  Chip,
  InputAdornment,
  MenuItem,
  Pagination,
  Skeleton,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { adminApi } from "../../api/endpoints";
import type { Role, User } from "../../api/types";
import { useAuth } from "../../auth/useAuth";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState } from "../../components/States";
import { useToast } from "../../components/Toast";
import { errorMessage } from "../../lib/errors";
import { formatDate, ROLE_LABELS } from "../../lib/format";
import { useDebounced } from "../../lib/useDebounced";

const ROLES: Role[] = ["USER", "ORGANIZER", "ADMIN"];

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());

  const users = useQuery({
    queryKey: ["admin", "users", { q, role, page }],
    queryFn: () => adminApi.users({ q: q || undefined, role: role || undefined, page }),
    placeholderData: keepPreviousData,
  });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { role?: Role; isActive?: boolean } }) => adminApi.updateUser(id, body),
    onSuccess: (res) => {
      toast(`${res.user.name} updated.`);
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast(errorMessage(e), "error"),
  });

  const row = (u: User) => {
    const self = u.id === me?.id;
    return (
      <TableRow key={u.id} hover>
        <TableCell>
          {u.name} {self && <Chip size="small" label="You" sx={{ ml: 1 }} />}
        </TableCell>
        <TableCell>{u.email}</TableCell>
        <TableCell>
          <TextField
            select
            size="small"
            value={u.role}
            disabled={self || update.isPending}
            onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value as Role } })}
            sx={{ minWidth: 150 }}
            slotProps={{ htmlInput: { "aria-label": `Role for ${u.name}` } }}
          >
            {ROLES.map((r) => (
              <MenuItem key={r} value={r}>
                {ROLE_LABELS[r]}
              </MenuItem>
            ))}
          </TextField>
        </TableCell>
        <TableCell>
          <Tooltip title={self ? "You cannot deactivate yourself" : u.isActive ? "Deactivate" : "Reactivate"}>
            <span>
              <Switch
                checked={u.isActive}
                disabled={self || update.isPending}
                onChange={(e) => update.mutate({ id: u.id, body: { isActive: e.target.checked } })}
                slotProps={{ input: { "aria-label": `${u.name} active` } }}
              />
            </span>
          </Tooltip>
        </TableCell>
        <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(u.createdAt)}</TableCell>
      </TableRow>
    );
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Change roles, or deactivate accounts to sign them out everywhere." />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
        <TextField
          label="Search name or email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
        />
        <TextField
          select
          label="Role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role | "");
            setPage(1);
          }}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All roles</MenuItem>
          {ROLES.map((r) => (
            <MenuItem key={r} value={r}>
              {ROLE_LABELS[r]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {users.isError && <ErrorState error={users.error} onRetry={() => void users.refetch()} />}
      {users.isLoading && <Skeleton variant="rounded" height={320} />}
      {users.data && users.data.items.length === 0 && <EmptyState title="No users match" description="Try another search." />}
      {users.data && users.data.items.length > 0 && (
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell>Joined</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>{users.data.items.map(row)}</TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
      {users.data && users.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 3 }}>
          <Pagination count={users.data.totalPages} page={page} onChange={(_e, p) => setPage(p)} />
        </Stack>
      )}
    </>
  );
}
