// REDSHIFT // Core Input Wrapper, Unscaled Tween Utility, State Machine, Room Builder & Post-FX Controller
using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Redshift
{
    public enum GameState { Title, Playing, Dialogue, Paused, Summary, Ending }

    // Supports BOTH New Input System and Legacy Input Manager cleanly with zero setup crashes!
    public static class RedshiftInput
    {
        public static float MoveX
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var kb = UnityEngine.InputSystem.Keyboard.current;
                if (kb == null) return 0f;
                return (kb.dKey.isPressed || kb.rightArrowKey.isPressed ? 1f : 0f)
                     - (kb.aKey.isPressed || kb.leftArrowKey.isPressed ? 1f : 0f);
#else
                return (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? 1f : 0f)
                     - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? 1f : 0f);
#endif
            }
        }

        public static bool JumpDown => KeyDown("space", KeyCode.Space) || KeyDown("w", KeyCode.W) || KeyDown("up", KeyCode.UpArrow);
        public static bool JumpHeld => KeyHeld("space", KeyCode.Space) || KeyHeld("w", KeyCode.W) || KeyHeld("up", KeyCode.UpArrow);
        public static bool RollDown => KeyDown("s", KeyCode.S) || KeyDown("down", KeyCode.DownArrow) || KeyDown("lctrl", KeyCode.LeftControl);
        public static bool DropHeld => KeyHeld("s", KeyCode.S) || KeyHeld("down", KeyCode.DownArrow);
        public static bool SlowmoHeld => KeyHeld("lshift", KeyCode.LeftShift) || KeyHeld("rshift", KeyCode.RightShift) || KeyHeld("q", KeyCode.Q) || MouseRightHeld;
        public static bool SlashDown => MouseLeftDown || KeyDown("j", KeyCode.J) || KeyDown("x", KeyCode.X);
        public static bool ThrowDown => KeyDown("f", KeyCode.F) || KeyDown("k", KeyCode.K) || KeyDown("e", KeyCode.E);
        public static bool InteractDown => KeyDown("e", KeyCode.E) || KeyDown("enter", KeyCode.Return);
        public static bool RetryDown => KeyDown("r", KeyCode.R);
        public static bool PauseDown => KeyDown("esc", KeyCode.Escape);
        public static bool MuteDown => KeyDown("m", KeyCode.M);
        public static bool AdvanceDown => KeyDown("space", KeyCode.Space) || KeyDown("enter", KeyCode.Return);
        public static bool Choice1Down => KeyDown("1", KeyCode.Alpha1);
        public static bool Choice2Down => KeyDown("2", KeyCode.Alpha2);

        public static bool MouseLeftDown
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = UnityEngine.InputSystem.Mouse.current;
                return m != null && m.leftButton.wasPressedThisFrame;
#else
                return Input.GetMouseButtonDown(0);
#endif
            }
        }

        public static bool MouseRightHeld
        {
            get
            {
#if ENABLE_INPUT_SYSTEM
                var m = UnityEngine.InputSystem.Mouse.current;
                return m != null && m.rightButton.isPressed;
#else
                return Input.GetMouseButton(1);
#endif
            }
        }

        public static Vector2 MouseWorld(Camera cam)
        {
            Vector3 sp;
#if ENABLE_INPUT_SYSTEM
            var m = UnityEngine.InputSystem.Mouse.current;
            sp = m != null ? (Vector3)m.position.ReadValue() : new Vector3(Screen.width * 0.6f, Screen.height * 0.5f, 0f);
#else
            sp = Input.mousePosition;
#endif
            sp.z = Mathf.Abs(cam.transform.position.z);
            return cam.ScreenToWorldPoint(sp);
        }

        private static bool KeyDown(string id, KeyCode legacy)
        {
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb == null) return false;
            switch (id)
            {
                case "space": return kb.spaceKey.wasPressedThisFrame;
                case "w": return kb.wKey.wasPressedThisFrame;
                case "s": return kb.sKey.wasPressedThisFrame;
                case "up": return kb.upArrowKey.wasPressedThisFrame;
                case "down": return kb.downArrowKey.wasPressedThisFrame;
                case "lctrl": return kb.leftCtrlKey.wasPressedThisFrame;
                case "j": return kb.jKey.wasPressedThisFrame;
                case "x": return kb.xKey.wasPressedThisFrame;
                case "f": return kb.fKey.wasPressedThisFrame;
                case "k": return kb.kKey.wasPressedThisFrame;
                case "e": return kb.eKey.wasPressedThisFrame;
                case "r": return kb.rKey.wasPressedThisFrame;
                case "m": return kb.mKey.wasPressedThisFrame;
                case "esc": return kb.escapeKey.wasPressedThisFrame;
                case "enter": return kb.enterKey.wasPressedThisFrame;
                case "1": return kb.digit1Key.wasPressedThisFrame;
                case "2": return kb.digit2Key.wasPressedThisFrame;
                default: return false;
            }
#else
            return Input.GetKeyDown(legacy);
#endif
        }

        private static bool KeyHeld(string id, KeyCode legacy)
        {
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb == null) return false;
            switch (id)
            {
                case "space": return kb.spaceKey.isPressed;
                case "w": return kb.wKey.isPressed;
                case "s": return kb.sKey.isPressed;
                case "up": return kb.upArrowKey.isPressed;
                case "down": return kb.downArrowKey.isPressed;
                case "lshift": return kb.leftShiftKey.isPressed;
                case "rshift": return kb.rightShiftKey.isPressed;
                case "q": return kb.qKey.isPressed;
                default: return false;
            }
#else
            return Input.GetKey(legacy);
#endif
        }
    }

    public static class Ease
    {
        public static float OutCubic(float t) => 1f - Mathf.Pow(1f - Mathf.Clamp01(t), 3f);
        public static float OutBack(float t) { const float c1 = 1.70158f; float c3 = c1 + 1f; float u = Mathf.Clamp01(t) - 1f; return 1f + c3 * u * u * u + c1 * u * u; }
        public static IEnumerator Tween(float duration, Action<float> apply, Func<float, float> ease, bool unscaled = true)
        {
            for (float t = 0f; t < 1f; t += (unscaled ? Time.unscaledDeltaTime : Time.deltaTime) / Mathf.Max(0.001f, duration))
            {
                apply(ease(t));
                yield return null;
            }
            apply(1f);
        }
    }

}
