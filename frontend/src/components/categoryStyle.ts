import type { SvgIconComponent } from "@mui/icons-material";
import MicIcon from "@mui/icons-material/Mic";
import ConstructionIcon from "@mui/icons-material/Construction";
import GroupsIcon from "@mui/icons-material/Groups";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import SportsSoccerIcon from "@mui/icons-material/SportsSoccer";
import CelebrationIcon from "@mui/icons-material/Celebration";
import HubIcon from "@mui/icons-material/Hub";
import MuseumIcon from "@mui/icons-material/Museum";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import type { EventCategory } from "../api/types";
import { brand } from "../theme";

export interface CategoryStyle {
  /** Main colour, used for chips and accents. */
  color: string;
  gradient: string;
  Icon: SvgIconComponent;
}

const g = (a: string, b: string) => `linear-gradient(135deg, ${a} 0%, ${b} 100%)`;

/** Colours from the original EventHub palette, one look per category. */
export const CATEGORY_STYLE: Record<EventCategory, CategoryStyle> = {
  CONFERENCE: { color: brand.primary, gradient: g(brand.primary, brand.secondary), Icon: MicIcon },
  WORKSHOP: { color: brand.cyan, gradient: g(brand.cyan, brand.primary), Icon: ConstructionIcon },
  MEETUP: { color: brand.pink, gradient: g(brand.pink, brand.accent), Icon: GroupsIcon },
  CONCERT: { color: brand.accent, gradient: g(brand.accent, brand.pink), Icon: MusicNoteIcon },
  SPORTS: { color: "#6d5df6", gradient: g(brand.secondary, brand.primary), Icon: SportsSoccerIcon },
  FESTIVAL: { color: brand.pink, gradient: g(brand.pink, "#ff9f1c"), Icon: CelebrationIcon },
  NETWORKING: { color: brand.cyan, gradient: g(brand.primary, brand.cyan), Icon: HubIcon },
  EXHIBITION: { color: "#b46cf0", gradient: g(brand.secondary, brand.accent), Icon: MuseumIcon },
  OTHER: { color: "#8ea2ff", gradient: g(brand.night, brand.primary), Icon: AutoAwesomeIcon },
};
