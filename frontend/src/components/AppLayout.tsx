import { Suspense, useState, type ReactNode } from "react";
import { alpha } from "@mui/material/styles";
import { brand } from "../theme";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  Link,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { Link as RouterLink, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { ROLE_LABELS } from "../lib/format";
import { ColorModeToggle } from "./ColorModeToggle";
import { FullPageLoader } from "./FullPageLoader";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { useToast } from "./Toast";

interface NavItem {
  to: string;
  label: string;
}

function useNavItems(): NavItem[] {
  const { user } = useAuth();
  const items: NavItem[] = [{ to: "/events", label: "Explore events" }];
  if (user) items.push({ to: "/tickets", label: "My tickets" });
  if (user && (user.role === "ORGANIZER" || user.role === "ADMIN")) items.push({ to: "/organizer", label: "Organiser" });
  if (user?.role === "ADMIN") items.push({ to: "/admin", label: "Admin" });
  return items;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function AppLayout() {
  const { user, status, logout } = useAuth();
  const navItems = useNavItems();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;

  const signOut = async () => {
    setMenuAnchor(null);
    setDrawerOpen(false);
    await logout();
    toast("You have been signed out.", "info");
    navigate("/");
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Link
        href="#main"
        sx={{
          position: "absolute",
          left: -9999,
          "&:focus": { left: 16, top: 8, zIndex: 2000, bgcolor: "background.paper", p: 1, borderRadius: "8px" },
        }}
      >
        Skip to content
      </Link>
      <AppBar
        position="sticky"
        sx={(theme) => ({
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: alpha(brand.ink, 0.72),
          backdropFilter: "saturate(180%) blur(14px)",
          color: "text.primary",
          ...theme.applyStyles("light", { bgcolor: "rgba(255,255,255,0.82)" }),
        })}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 1, minHeight: { xs: 64, md: 72 } }}>
            <IconButton aria-label="Open menu" edge="start" color="inherit" onClick={() => setDrawerOpen(true)} sx={{ display: { md: "none" } }}>
              <MenuIcon />
            </IconButton>
            <Logo />
            <Stack component="nav" aria-label="Main" direction="row" spacing={0.5} sx={{ display: { xs: "none", md: "flex" }, flexGrow: 1 }}>
              {navItems.map((item) => (
                <Button
                  key={item.to}
                  component={NavLink}
                  to={item.to}
                  color="inherit"
                  sx={{
                    color: "text.secondary",
                    px: 2,
                    "&:hover": { color: "text.primary", bgcolor: "action.hover" },
                    "&.active": { color: "text.primary", bgcolor: alpha(brand.primary, 0.18), boxShadow: `inset 0 0 0 1px ${alpha(brand.primary, 0.35)}` },
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </Stack>
            <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />
            <ColorModeToggle />
            {status === "authenticated" && user ? (
              <>
                <NotificationBell />
                <IconButton aria-label="Account menu" onClick={(e) => setMenuAnchor(e.currentTarget)} sx={{ p: 0.5 }}>
                  <Avatar sx={{ width: 36, height: 36, backgroundImage: `linear-gradient(135deg, ${brand.cyan}, ${brand.primary})`, color: "#fff", fontSize: 14, fontWeight: 800 }}>{initials(user.name)}</Avatar>
                </IconButton>
                <Menu
                  anchorEl={menuAnchor}
                  open={menuAnchor !== null}
                  onClose={() => setMenuAnchor(null)}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                  <Box sx={{ px: 2, py: 1 }}>
                    <Typography sx={{ fontWeight: 700 }}>{user.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {user.email} · {ROLE_LABELS[user.role]}
                    </Typography>
                  </Box>
                  <Divider />
                  <MenuItem component={RouterLink} to="/account" onClick={() => setMenuAnchor(null)}>
                    Account settings
                  </MenuItem>
                  <MenuItem component={RouterLink} to="/notifications" onClick={() => setMenuAnchor(null)}>
                    Notifications
                  </MenuItem>
                  <MenuItem onClick={() => void signOut()}>Sign out</MenuItem>
                </Menu>
              </>
            ) : status === "anonymous" ? (
              <Stack direction="row" spacing={1}>
                <Button component={RouterLink} to={loginHref} color="inherit">
                  Sign in
                </Button>
                <Button component={RouterLink} to="/register" variant="contained" sx={{ display: { xs: "none", sm: "inline-flex" } }}>
                  Get started
                </Button>
              </Stack>
            ) : null}
          </Toolbar>
        </Container>
      </AppBar>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 280 }} role="navigation" aria-label="Mobile">
          <Box sx={{ p: 2 }}>
            <Logo onClick={() => setDrawerOpen(false)} />
          </Box>
          <Divider />
          <List>
            <ListItemButton component={RouterLink} to="/" onClick={() => setDrawerOpen(false)}>
              <ListItemText primary="Home" />
            </ListItemButton>
            {navItems.map((item) => (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                sx={{ mx: 1, borderRadius: "10px", "&.active": { bgcolor: alpha(brand.primary, 0.18), color: "text.primary" } }}
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          <Divider />
          <List>
            {user ? (
              <>
                <ListItemButton component={RouterLink} to="/account" onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary="Account settings" />
                </ListItemButton>
                <ListItemButton onClick={() => void signOut()}>
                  <ListItemText primary="Sign out" />
                </ListItemButton>
              </>
            ) : (
              <>
                <ListItemButton component={RouterLink} to={loginHref} onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary="Sign in" />
                </ListItemButton>
                <ListItemButton component={RouterLink} to="/register" onClick={() => setDrawerOpen(false)}>
                  <ListItemText primary="Create an account" />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </Drawer>

      <Box component="main" id="main" tabIndex={-1} sx={{ flexGrow: 1, py: { xs: 3, md: 5 }, outline: "none" }}>
        <Container maxWidth="lg">
          <Suspense fallback={<FullPageLoader />}>
            <Outlet />
          </Suspense>
        </Container>
      </Box>

      <Box component="footer" sx={{ bgcolor: brand.ink, color: "#94a3b8", pt: { xs: 6, md: 8 }, pb: 4, mt: 6, borderTop: "1px solid rgba(148,163,184,0.12)" }}>
        <Container maxWidth="lg">
          <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "1fr 1fr", md: "2fr 1fr 1fr 1fr" } }}>
            <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" }, color: "#fff" }}>
              <Logo />
              <Typography variant="body2" sx={{ mt: 2, maxWidth: 320, color: "#94a3b8" }}>
                Discover conferences, workshops, concerts and meetups — and host your own, from registration to the door.
              </Typography>
            </Box>
            <FooterColumn title="Discover">
              <FooterLink to="/events">Explore events</FooterLink>
              <FooterLink to="/events?category=CONCERT">Concerts</FooterLink>
              <FooterLink to="/events?category=WORKSHOP">Workshops</FooterLink>
              <FooterLink to="/events?category=CONFERENCE">Conferences</FooterLink>
            </FooterColumn>
            <FooterColumn title="Organisers">
              {user && (user.role === "ORGANIZER" || user.role === "ADMIN") ? (
                <>
                  <FooterLink to="/organizer">My events</FooterLink>
                  <FooterLink to="/organizer/events/new">Create an event</FooterLink>
                </>
              ) : (
                <FooterLink to="/register?type=organizer">Host an event</FooterLink>
              )}
            </FooterColumn>
            <FooterColumn title="Account">
              {user ? (
                <>
                  <FooterLink to="/tickets">My tickets</FooterLink>
                  <FooterLink to="/account">Settings</FooterLink>
                </>
              ) : (
                <>
                  <FooterLink to="/register">Create an account</FooterLink>
                  <FooterLink to="/forgot-password">Reset your password</FooterLink>
                </>
              )}
            </FooterColumn>
          </Box>
          <Divider sx={{ my: 4, borderColor: "rgba(148,163,184,0.12)" }} />
          <Typography variant="body2">© {new Date().getFullYear()} EventHub. All events are free to join.</Typography>
        </Container>
      </Box>
      <ScrollRestoration />
    </Box>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.25}>
      <Typography variant="overline" sx={{ color: "#e2e8f0", lineHeight: 2 }}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link component={RouterLink} to={to} underline="none" variant="body2" sx={{ color: "#94a3b8", fontWeight: 500, width: "fit-content", "&:hover": { color: brand.cyan } }}>
      {children}
    </Link>
  );
}
