import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, IconButton, List, ListItem, ListItemButton, ListItemText, Pagination, Skeleton, Stack, Tab, Tabs, Tooltip } from "@mui/material";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import { useNavigate, useSearchParams } from "react-router-dom";
import { notificationsApi } from "../api/endpoints";
import type { AppNotification } from "../api/types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState, ErrorState } from "../components/States";
import { useToast } from "../components/Toast";
import { errorMessage } from "../lib/errors";
import { timeAgo } from "../lib/format";

export default function NotificationsPage() {
  const [params, setParams] = useSearchParams();
  const unreadOnly = params.get("filter") === "unread";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const list = useQuery({
    queryKey: ["notifications", "list", { unreadOnly, page }],
    queryFn: () => notificationsApi.list({ unreadOnly, page }),
  });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const onError = (e: unknown) => toast(errorMessage(e), "error");
  const markRead = useMutation({ mutationFn: notificationsApi.markRead, onSettled: invalidate, onError });
  const markAll = useMutation({ mutationFn: notificationsApi.markAllRead, onSettled: invalidate, onError });
  const remove = useMutation({ mutationFn: notificationsApi.remove, onSettled: invalidate, onError });

  const open = (n: AppNotification) => {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.link) navigate(n.link);
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        actions={
          <Button onClick={() => markAll.mutate()} disabled={markAll.isPending || (list.data?.unreadCount ?? 0) === 0}>
            Mark all as read
          </Button>
        }
      />
      <Tabs
        value={unreadOnly ? "unread" : "all"}
        onChange={(_e, v: string) => setParams(v === "unread" ? { filter: "unread" } : {}, { replace: true })}
        sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="all" label="All" />
        <Tab value="unread" label={`Unread${list.data ? ` (${list.data.unreadCount})` : ""}`} />
      </Tabs>

      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isLoading && <Skeleton variant="rounded" height={240} />}
      {list.data && list.data.items.length === 0 && (
        <EmptyState icon={<NotificationsNoneIcon fontSize="inherit" />} title={unreadOnly ? "No unread notifications" : "No notifications yet"} description="Updates about your tickets and events will appear here." />
      )}
      {list.data && list.data.items.length > 0 && (
        <Card>
          <List disablePadding>
            {list.data.items.map((n) => (
              <ListItem
                key={n.id}
                divider
                disablePadding
                secondaryAction={
                  <Tooltip title="Delete">
                    <IconButton edge="end" aria-label={`Delete notification: ${n.title}`} onClick={() => remove.mutate(n.id)}>
                      <DeleteOutlinedIcon />
                    </IconButton>
                  </Tooltip>
                }
                sx={{ bgcolor: n.readAt ? undefined : "action.hover" }}
              >
                <ListItemButton onClick={() => open(n)} sx={{ pr: 8 }}>
                  <ListItemText
                    primary={n.title}
                    secondary={`${n.body} · ${timeAgo(n.createdAt)}`}
                    slotProps={{ primary: { sx: { fontWeight: n.readAt ? 400 : 700 } } }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Card>
      )}
      {list.data && list.data.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", mt: 3 }}>
          <Pagination
            count={list.data.totalPages}
            page={page}
            onChange={(_e, p) => setParams({ ...(unreadOnly ? { filter: "unread" } : {}), ...(p > 1 ? { page: String(p) } : {}) })}
          />
        </Stack>
      )}
    </>
  );
}
