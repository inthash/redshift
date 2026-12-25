// REDSHIFT // Complete Branching Neo-Noir Story, Interrupts & Campaign Sequence
using System.Collections.Generic;
using UnityEngine;

namespace Redshift
{
    public class ChoiceOption
    {
        public string label, next, flagKey;
        public bool interrupt;
        public ChoiceOption(string label, string next, bool interrupt = false, string flagKey = null)
        {
            this.label = label; this.next = next; this.interrupt = interrupt; this.flagKey = flagKey;
        }
    }

    public class DialogueNode
    {
        public string id, speaker, text, next, flagKey, triggerEnding;
        public float interruptAfter, interruptDuration;
        public ChoiceOption interruptChoice;
        public List<ChoiceOption> choices = new List<ChoiceOption>();
    }

    public class FlowEntry
    {
        public string id, kind, target, bg, track, rain, next, tapeLabel, title;
    }

    public static class StoryData
    {
        public static Color GetSpeakerAccent(string sp)
        {
            switch (sp)
            {
                case "KAI":    return Palette.RimCyan;
                case "MERCER": return Palette.SodiumAmber;
                case "MINA":   return Palette.Hex("#FFE27A");
                case "DIAZ":   return Palette.Hex("#FF708E");
                case "NADIA":  return Palette.Hex("#63FFB8");
                case "ROUX":   return Palette.BloodCrimson;
                case "ELENA":  return Palette.OrchidViolet;
                default:       return Palette.Hex("#FF5B7C");
            }
        }

        public static string GetSpeakerRole(string sp)
        {
            switch (sp)
            {
                case "KAI":    return "SUBJECT 04 // APT 4B";
                case "MERCER": return "PSYCHIATRIST // HANDLER";
                case "MINA":   return "NEIGHBOR // UNIT 4A";
                case "DIAZ":   return "THE COURIER // TARGET 01";
                case "NADIA":  return "SPLICER // PIRATE RADIO";
                case "ROUX":   return "CLEANER // SL-09";
                case "ELENA":  return "PROJECT SOLSTICE LEAD";
                default:       return "ARCHIVE PLAYBACK";
            }
        }

        public static readonly Dictionary<string, FlowEntry> Flow = new Dictionary<string, FlowEntry>
        {
            ["prologue_dlg"] = new FlowEntry { id = "prologue_dlg", kind = "dialogue", target = "prologue",    track = "rain",      rain = "heavy",  next = "tape01_a",    tapeLabel = "PROLOGUE", title = "CASSETTE 01" },
            ["tape01_a"]     = new FlowEntry { id = "tape01_a",     kind = "level",    target = "tape01_a",    track = "nightline", rain = "heavy",  next = "tape01_b",    tapeLabel = "TAPE 01",  title = "NEON TRANSIT" },
            ["tape01_b"]     = new FlowEntry { id = "tape01_b",     kind = "level",    target = "tape01_b",    track = "nightline", rain = "light",  next = "diaz_dlg",    tapeLabel = "TAPE 01B", title = "MAINTENANCE DECK" },
            ["diaz_dlg"]     = new FlowEntry { id = "diaz_dlg",     kind = "dialogue", target = "diaz",        track = "rain",      rain = "light",  next = "apt4b_1",     tapeLabel = "TAPE 01",  title = "THE COURIER" },
            ["apt4b_1"]      = new FlowEntry { id = "apt4b_1",      kind = "hub",      target = "apt4b",       track = "rain",      rain = "heavy",  next = "session_01",  tapeLabel = "HUB 01",   title = "APT 4B // RAIN" },
            ["session_01"]   = new FlowEntry { id = "session_01",   kind = "dialogue", target = "session01",   track = "rain",      rain = "indoor", next = "tape02_a",    tapeLabel = "SESSION 1",title = "DR. MERCER" },
            ["tape02_a"]     = new FlowEntry { id = "tape02_a",     kind = "level",    target = "tape02_a",    track = "arcade",    rain = "heavy",  next = "tape02_b",    tapeLabel = "TAPE 02",  title = "GLASS ARCADE" },
            ["tape02_b"]     = new FlowEntry { id = "tape02_b",     kind = "level",    target = "tape02_b",    track = "arcade",    rain = "indoor", next = "nadia_dlg",   tapeLabel = "TAPE 02B", title = "CRT HALL" },
            ["nadia_dlg"]    = new FlowEntry { id = "nadia_dlg",    kind = "dialogue", target = "nadia",       track = "rain",      rain = "indoor", next = "session_02",  tapeLabel = "TAPE 02",  title = "PIRATE BROADCAST" },
            ["session_02"]   = new FlowEntry { id = "session_02",   kind = "dialogue", target = "session02",   track = "rain",      rain = "indoor", next = "tape03_a",    tapeLabel = "LOG 02",   title = "WARD 4A STATIC" },
            ["tape03_a"]     = new FlowEntry { id = "tape03_a",     kind = "level",    target = "tape03_a",    track = "redward",   rain = "none",   next = "tape03_boss", tapeLabel = "TAPE 03",  title = "COLD STORAGE" },
            ["tape03_boss"]  = new FlowEntry { id = "tape03_boss",  kind = "level",    target = "tape03_boss", track = "redward",   rain = "none",   next = "roux_dlg",    tapeLabel = "BOSS 01",  title = "ROUX" },
            ["roux_dlg"]     = new FlowEntry { id = "roux_dlg",     kind = "dialogue", target = "roux",        track = "rain",      rain = "none",   next = "tape04_a",    tapeLabel = "TAPE 03",  title = "CRACKED MASK" },
            ["tape04_a"]     = new FlowEntry { id = "tape04_a",     kind = "level",    target = "tape04_a",    track = "orchid",    rain = "heavy",  next = "elena_dlg",   tapeLabel = "TAPE 04",  title = "ORCHID ROOF" },
            ["elena_dlg"]    = new FlowEntry { id = "elena_dlg",    kind = "dialogue", target = "elena",       track = "orchid",    rain = "heavy",  next = "tape05_a",    tapeLabel = "TAPE 04",  title = "ELENA VANCE" },
            ["tape05_a"]     = new FlowEntry { id = "tape05_a",     kind = "level",    target = "tape05_a",    track = "zerohour",  rain = "light",  next = "tape05_boss", tapeLabel = "TAPE 05",  title = "ZERO HOUR" },
            ["tape05_boss"]  = new FlowEntry { id = "tape05_boss",  kind = "level",    target = "tape05_boss", track = "zerohour",  rain = "light",  next = "final_choice",tapeLabel = "FINAL BOSS",title = "DR. MERCER" },
            ["final_choice"] = new FlowEntry { id = "final_choice", kind = "dialogue", target = "finalChoice", track = "rain",      rain = "light",  next = null,          tapeLabel = "EPILOGUE", title = "CASE SL-09" }
        };

        public static readonly string[] TapeSelectIds = new[]
        {
            "tape01_a", "apt4b_1", "tape02_a", "session_02", "tape03_a", "tape04_a", "tape05_a", "tape05_boss"
        };

        public static Dictionary<string, DialogueNode> GetScript(string id)
        {
            var d = new Dictionary<string, DialogueNode>();
            void Add(DialogueNode n) => d[n.id] = n;

            switch (id)
            {
                case "prologue":
                    Add(new DialogueNode { id = "p1", speaker = "TAPE", text = "[TAPE 01 — 11:42 PM] Subject 04 dosage verified: 12mg Solstice (SL-09). Play the cassette while you work. Leave no witnesses on Platform A.", next = "p2" });
                    Add(new DialogueNode { id = "p2", speaker = "KAI",  text = "Every night, the same brown envelope under the door. A name. A keycard. And a cold little clock ticking behind my eyes.", next = "p3" });
                    Add(new DialogueNode { id = "p3", speaker = "KAI",  text = "When SL-09 hits, bullets crawl like moths. If I die, the tape rewinds. Only the run where I breathe gets printed.", choices = { new ChoiceOption("BEGIN TAPE 01 — NEON TRANSIT", null) } });
                    break;

                case "diaz":
                    Add(new DialogueNode { id = "d1", speaker = "DIAZ", text = "Wait—put the blade down! I'm just a courier! Look at the burn scar on your wrist—", interruptAfter = 1.2f, interruptDuration = 4.5f, interruptChoice = new ChoiceOption("[CUT HIM OFF] Silence him now.", "d_cut", true, "CUT_DIAZ"), next = "d2" });
                    Add(new DialogueNode { id = "d2", speaker = "DIAZ", text = "She's already dead, Hal! Ward 4A burned in '91! Whoever hands you those envelopes is erasing the receipts!", flagKey = "WRIST_SCAR", choices = { new ChoiceOption("Listen and leave him breathing.", "d_end", false, "SPARED_DIAZ"), new ChoiceOption("Demand to know who leaked the tape.", "d_ask") } });
                    Add(new DialogueNode { id = "d_ask", speaker = "DIAZ", text = "Nadia Kova at the Glass Arcade. And check the light under Door 4A when you get home...", next = "d_end" });
                    Add(new DialogueNode { id = "d_cut", speaker = "KAI",  text = "No more static. Dossier closed. Rain covers the rest.", next = "d_end" });
                    Add(new DialogueNode { id = "d_end", speaker = "TAPE", text = "[PLAYBACK COMPLETE] Returning to Apartment 4B." });
                    break;

                case "minaDoor":
                    Add(new DialogueNode { id = "m1", speaker = "MINA", text = "Mr. Kai! I brought you a yellow paper crane so the hallway monsters stay out tonight.", next = "m2" });
                    Add(new DialogueNode { id = "m2", speaker = "MINA", text = "Why does your shiny broom have red paint on the tip? And why does it smell like burnt paper outside 4A?", choices = { new ChoiceOption("\"It's rust. Lock your chain, Mina.\"", "m_end", false, "PROMISED_MINA"), new ChoiceOption("\"Mina... what year is it right now?\"", "m_glitch") } });
                    Add(new DialogueNode { id = "m_glitch", speaker = "MINA", text = "It's always Tuesday when you open the door. Goodnight, Hal.", next = "m_end" });
                    Add(new DialogueNode { id = "m_end", speaker = "KAI", text = "...She never told me my old name." });
                    break;

                case "session01":
                    Add(new DialogueNode { id = "s1", speaker = "MERCER", text = "Sit, Kai. Jasmine tea? How did the courier run feel?", choices = { new ChoiceOption("\"Clean. You sent the envelope?\"", "s_clean"), new ChoiceOption("\"He called me Hal. Mentioned Ward 4A.\"", "s_probe", false, "CONFRONTED") } });
                    Add(new DialogueNode { id = "s_clean", speaker = "MERCER", text = "I only help you process the dreams. Without Solstice, the tremors return inside forty-eight hours.", next = "s_dose" });
                    Add(new DialogueNode { id = "s_probe", speaker = "MERCER", text = "Delusional projection. The men on those dossiers say anything to buy ten seconds—", interruptAfter = 1.2f, interruptDuration = 4.5f, interruptChoice = new ChoiceOption("[SLAM THE CUP] \"STOP LYING TO ME.\"", "s_slam", true, "SLAMMED_CUP"), next = "s_dose" });
                    Add(new DialogueNode { id = "s_slam", speaker = "MERCER", text = "Porcelain is cheap, Kai. Your stability isn't. Breathe.", next = "s_dose" });
                    Add(new DialogueNode { id = "s_dose", speaker = "MERCER", text = "Next tape: Glass Arcade. Find Nadia Kova before she broadcasts another hallucination.", choices = { new ChoiceOption("Accept the SL-09 vial.", "s_end"), new ChoiceOption("Pocket the vial. Refuse the dose.", "s_ref", false, "REFUSED_DOSE") } });
                    Add(new DialogueNode { id = "s_ref", speaker = "KAI", text = "My hands shake all the way down the stairwell. For the first time in years, the rain feels sharp." });
                    Add(new DialogueNode { id = "s_end", speaker = "KAI", text = "Cold mercury down the throat. The hallway goes quiet again." });
                    break;

                case "nadia":
                    Add(new DialogueNode { id = "n1", speaker = "NADIA", text = "Too late, ghost-boy! I already pushed the Ward 4A audio live on every dead TV in New Halcyon!", interruptAfter = 1.1f, interruptDuration = 4.2f, interruptChoice = new ChoiceOption("[SMASH CONSOLE]", "n_tape", true), next = "n_tape" });
                    Add(new DialogueNode { id = "n_tape", speaker = "TAPE", text = "[REEL 1991-09-14] *glass shattering* — child's laughter — then YOUR voice: \"Mina, close your eyes. I've got you—\"", flagKey = "HEARD_TAPE", next = "n3" });
                    Add(new DialogueNode { id = "n3", speaker = "NADIA", text = "There IS no Apartment 4A. Cold Storage on Pier 7 holds Mercer's ledger. Go see what he turned you into." });
                    break;

                case "session02":
                    Add(new DialogueNode { id = "s2_1", speaker = "TAPE", text = "[MEMORY CORRUPTION] Outside 4A, the door is charred black. Yellow tape crosses the frame: CONDEMNED — 1991.", next = "s2_2" });
                    Add(new DialogueNode { id = "s2_2", speaker = "MERCER", text = "You disobeyed protocol, Kai. Give me the reel from the arcade.", interruptAfter = 1.2f, interruptDuration = 4.2f, interruptChoice = new ChoiceOption("[DRAW BLADE] \"Who died in Ward 4A?\"", "s2_3", true, "DREW_ON_MERCER"), next = "s2_3" });
                    Add(new DialogueNode { id = "s2_3", speaker = "MERCER", text = "I built that hallway inside your skull with twelve milligrams a day so you'd stop screaming. Pier 7. Roux is waiting to cancel your tape.", next = "s2_4" });
                    Add(new DialogueNode { id = "s2_4", speaker = "KAI", text = "No more envelopes. Tonight I cut the projector." });
                    break;

                case "roux":
                    Add(new DialogueNode { id = "r1", speaker = "ROUX", text = "*porcelain mask cracks* ...Still faster than the clock, Hal.", next = "r2" });
                    Add(new DialogueNode { id = "r2", speaker = "ROUX", text = "We weren't assassins. We tried to expose Project Solstice. He broke me with needles—and broke you with a ghost.", next = "r3" });
                    Add(new DialogueNode { id = "r3", speaker = "ROUX", text = "Go to the Orchid Roof. Elena Vance still holds the last truth." });
                    break;

                case "elena":
                    Add(new DialogueNode { id = "e1", speaker = "ELENA", text = "When Mercer torched Ward 4A, you swallowed a lethal dose of SL-09 to buy four seconds inside the fire—and threw Mina out the chute.", next = "e2" });
                    Add(new DialogueNode { id = "e2", speaker = "ELENA", text = "*She holds up a folded yellow paper crane.* She survived, Hal. She's waiting on the dawn train out of Sector 9. End Mercer's master reel." });
                    break;

                case "finalChoice":
                    Add(new DialogueNode { id = "f1", speaker = "MERCER", text = "*Bleeding on the white marble.* Take my last vial, Hal. Five seconds and all this fades back into warm rain and Mina knocking at 4B. Isn't a kind lie better than an empty morning?", choices = { new ChoiceOption("CRUSH THE VIAL. BURN THE MASTER TAPE.", "f_good", false, "END_TRUE"), new ChoiceOption("TAKE THE VIAL. KEEP THE DREAM ALIVE.", "f_bad", false, "END_BAD") } });
                    Add(new DialogueNode { id = "f_good", speaker = "KAI", text = "She's not a ghost on your cassette, Julian. I don't need to rewind anymore.", triggerEnding = "true" });
                    Add(new DialogueNode { id = "f_bad", speaker = "MERCER", text = "*A metallic click. The VHS spool whirs backward.* Sleep well, Hal. I'll slide Tape 06 under your door at midnight.", triggerEnding = "overwrite" });
                    break;
            }
            return d;
        }
    }
}
