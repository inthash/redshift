// REDSHIFT // Automated Unity 6 URP 2D Scene & Build Settings Builder
#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Redshift.Editor
{
    public static class RedshiftSceneBuilder
    {
        [MenuItem("REDSHIFT/Build Scene & Settings")]
        public static void BuildAll()
        {
            Directory.CreateDirectory("Assets/Scenes");
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Main orthographic camera with URP post-processing enabled
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            var cam = camGo.AddComponent<Camera>();
            cam.orthographic = true;
            cam.orthographicSize = 4.5f;
            cam.backgroundColor = Palette.Abyss;
            cam.transform.position = new Vector3(8f, 4.5f, -10f);
            camGo.AddComponent<AudioListener>();
            var uac = camGo.AddComponent<UniversalAdditionalCameraData>();
            uac.renderPostProcessing = true;

            // Global Volume (Bloom + ACES Tonemapping + Vignette + Chromatic Aberration)
            var volGo = new GameObject("GlobalVolume");
            var vol = volGo.AddComponent<Volume>();
            vol.isGlobal = true;
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            var bloom = profile.Add<Bloom>(true); bloom.threshold.value = 0.85f; bloom.intensity.value = 0.72f;
            var tone = profile.Add<Tonemapping>(true); tone.mode.value = TonemappingMode.ACES;
            var vig = profile.Add<Vignette>(true); vig.intensity.value = 0.28f; vig.color.value = Palette.Abyss;
            var chr = profile.Add<ChromaticAberration>(true); chr.intensity.value = 0.04f;
            AssetDatabase.CreateAsset(profile, "Assets/Scenes/RedshiftVolumeProfile.asset");
            vol.sharedProfile = profile;

            // GameManager bootstrapper (spawns Audio, UI, Levels, Bosses, Dialogue!)
            new GameObject("REDSHIFT_GameManager").AddComponent<GameManager>();

            const string scenePath = "Assets/Scenes/RedshiftMain.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };

            PlayerSettings.productName = "REDSHIFT";
            PlayerSettings.companyName = "NewHalcyon";
            PlayerSettings.defaultScreenWidth = 1280;
            PlayerSettings.defaultScreenHeight = 720;
            PlayerSettings.runInBackground = true;

            // Highest quality tier for desktop
            if (QualitySettings.names.Length > 0)
                QualitySettings.SetQualityLevel(QualitySettings.names.Length - 1, true);

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[REDSHIFT] Scene, Volume Profile, and Build Settings created successfully.");
        }

        [MenuItem("REDSHIFT/Build Windows Executable")]
        public static void BuildWindowsExe()
        {
            BuildAll();
            Directory.CreateDirectory(@"D:\New\RedshiftBuild");
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { "Assets/Scenes/RedshiftMain.unity" },
                locationPathName = @"D:\New\RedshiftBuild\REDSHIFT.exe",
                target = BuildTarget.StandaloneWindows64,
                options = BuildOptions.None
            };
            var report = BuildPipeline.BuildPlayer(opts);
            Debug.Log($"[REDSHIFT] Windows build result: {report.summary.result} ({report.summary.totalSize / (1024 * 1024)} MB)");
            if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
                EditorApplication.Exit(1);
        }
    }
}
#endif
