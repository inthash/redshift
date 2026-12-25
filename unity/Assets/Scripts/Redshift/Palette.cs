// REDSHIFT // Single-source-of-truth Art Bible & Theme Palettes (URP 2D)
using UnityEngine;

namespace Redshift
{
    public enum LevelTheme { Transit, Apt4B, Arcade, Storage, Orchid, Clinic }

    public static class Palette
    {
        // Core Art Bible Palette (every material, sprite, particle, light, and UI element reads here)
        public static readonly Color Abyss         = Hex("#07060D");
        public static readonly Color SlateWall     = Hex("#141926");
        public static readonly Color SlateEdge     = Hex("#2D3B56");
        public static readonly Color RimCyan       = Hex("#2CF3E9");
        public static readonly Color BloodCrimson  = Hex("#FF2952");
        public static readonly Color BloodDark     = Hex("#8F0A26");
        public static readonly Color SodiumAmber   = Hex("#FFBE40");
        public static readonly Color ArcadeMagenta = Hex("#FF48B0");
        public static readonly Color ArcadeMint    = Hex("#46FFD0");
        public static readonly Color FreezerBlue   = Hex("#6EC9FF");
        public static readonly Color OrchidViolet  = Hex("#F094FF");
        public static readonly Color ClinicIvory   = Hex("#E6E0DC");
        public static readonly Color ClinicMarble  = Hex("#CFC9C5");
        public static readonly Color ClinicRed     = Hex("#FF1F4A");
        public static readonly Color PaperWhite    = Hex("#F5ECE6");
        public static readonly Color MutedLavender = Hex("#9B93AA");
        public static readonly Color PureWhite     = Hex("#FFFFFF");
        public static readonly Color VoidShadow    = Hex("#0B0A14");
        public static readonly Color PanelBg       = new Color(0.043f, 0.035f, 0.078f, 0.90f);
        public static readonly Color WoodDoor      = Hex("#6B4228");
        public static readonly Color GlassTint     = new Color(0.57f, 0.92f, 1.0f, 0.34f);

        public static Color Hex(string hex)
        {
            if (ColorUtility.TryParseHtmlString(hex, out Color c)) return c;
            return Color.magenta;
        }

        public static Color WithAlpha(Color c, float a) => new Color(c.r, c.g, c.b, a);

        public struct ThemeSet
        {
            public Color bgTop, bgBot, wall, wallEdge, floor, accent, accent2, danger;
            public bool lightMode;
        }

        public static ThemeSet GetTheme(LevelTheme t)
        {
            switch (t)
            {
                case LevelTheme.Apt4B:
                    return new ThemeSet
                    {
                        bgTop = Hex("#090717"), bgBot = Hex("#1D142C"),
                        wall = Hex("#1B1420"), wallEdge = Hex("#443242"), floor = Hex("#140F19"),
                        accent = SodiumAmber, accent2 = RimCyan, danger = BloodCrimson, lightMode = false
                    };
                case LevelTheme.Arcade:
                    return new ThemeSet
                    {
                        bgTop = Hex("#090414"), bgBot = Hex("#210C2D"),
                        wall = Hex("#181026"), wallEdge = Hex("#422862"), floor = Hex("#110B1C"),
                        accent = ArcadeMagenta, accent2 = ArcadeMint, danger = BloodCrimson, lightMode = false
                    };
                case LevelTheme.Storage:
                    return new ThemeSet
                    {
                        bgTop = Hex("#070E16"), bgBot = Hex("#142330"),
                        wall = Hex("#161E28"), wallEdge = Hex("#3A4B5C"), floor = Hex("#10161E"),
                        accent = FreezerBlue, accent2 = BloodCrimson, danger = BloodCrimson, lightMode = false
                    };
                case LevelTheme.Orchid:
                    return new ThemeSet
                    {
                        bgTop = Hex("#100822"), bgBot = Hex("#2A163D"),
                        wall = Hex("#1A1526"), wallEdge = Hex("#4D3B66"), floor = Hex("#14111E"),
                        accent = OrchidViolet, accent2 = Hex("#63FFB8"), danger = BloodCrimson, lightMode = false
                    };
                case LevelTheme.Clinic:
                    return new ThemeSet
                    {
                        bgTop = Hex("#D7D1CE"), bgBot = Hex("#EBE6E2"),
                        wall = Hex("#CBC4C0"), wallEdge = Hex("#8A7E7B"), floor = Hex("#DCD6D2"),
                        accent = ClinicRed, accent2 = Hex("#1A1622"), danger = ClinicRed, lightMode = true
                    };
                default:
                    return new ThemeSet
                    {
                        bgTop = Hex("#050814"), bgBot = Hex("#111A34"),
                        wall = SlateWall, wallEdge = SlateEdge, floor = Hex("#0F131F"),
                        accent = RimCyan, accent2 = SodiumAmber, danger = BloodCrimson, lightMode = false
                    };
            }
        }
    }
}
