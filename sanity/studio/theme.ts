import {buildTheme} from "@sanity/themer";

/** The website's bottle green and paper, so Studio feels like the same place. */
export const theme = buildTheme({
  light: {accent: "#17705a", text: "#5d6f67", background: "#ffffff"},
  dark: {accent: "#3f9c80", text: "#84978e", background: "#0d1613"},
});
