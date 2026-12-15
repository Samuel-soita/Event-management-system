import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Box, Button, Divider, IconButton, List, ListItemButton, ListItemText, Menu, Tooltip, Typography } from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { notificationsApi } from "../api/endpoints";
import { timeAgo } from "../lib/format";

export function NotificationBell() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const count = useQuery({ queryKey: ["notifications", "count"], queryFn: notificationsApi.unreadCount, refetchInterval: 60_000 });
  const recent = useQuery({
    queryKey: ["notifications", "list", { unreadOnly: false, page: 1 }],
    queryFn: () => notificationsApi.list({ page: 1 }),
    enabled: anchor !== null,
  });
  const markRead = useMutation({
    mutationFn: notificationsApi.markRead,
    onSettled: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = count.data?.unreadCount ?? 0;
  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          color="inherit"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <Badge badgeContent={unread} color="error" max={99}>
            <NotificationsIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { width: 360, maxWidth: "calc(100vw - 32px)" } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Notifications
          </Typography>
        </Box>
        <Divider />
        {recent.isLoading && <Typography sx={{ px: 2, py: 2 }} color="text.secondary">Loading…</Typography>}
        {recent.isError && <Typography sx={{ px: 2, py: 2 }} color="error">Could not load notifications.</Typography>}
        {recent.data && recent.data.items.length === 0 && (
          <Typography sx={{ px: 2, py: 2 }} color="text.secondary">
            You are all caught up.
          </Typography>
        )}
        <List dense disablePadding>
          {recent.data?.items.slice(0, 5).map((n) => (
            <ListItemButton
              key={n.id}
              onClick={() => {
                setAnchor(null);
                if (!n.readAt) markRead.mutate(n.id);
                if (n.link) navigate(n.link);
              }}
              sx={{ alignItems: "flex-start", bgcolor: n.readAt ? undefined : "action.hover" }}
            >
              <ListItemText
                primary={n.title}
                secondary={`${n.body} · ${timeAgo(n.createdAt)}`}
                slotProps={{ primary: { sx: { fontWeight: n.readAt ? 400 : 700 } } }}
              />
            </ListItemButton>
          ))}
        </List>
        <Divider />
        <Box sx={{ p: 1, textAlign: "center" }}>
          <Button component={RouterLink} to="/notifications" onClick={() => setAnchor(null)} size="small">
            See all notifications
          </Button>
        </Box>
      </Menu>
    </>
  );
}
