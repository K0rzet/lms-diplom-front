use std::net::TcpStream;
use std::time::Duration;
use tauri::Manager;

const OTA_SERVER: &str = "vkr.ilyacode.ru:443";
const OTA_URL: &str = "https://vkr.ilyacode.ru";

fn is_server_reachable() -> bool {
    OTA_SERVER
        .parse()
        .ok()
        .and_then(|addr| TcpStream::connect_timeout(&addr, Duration::from_secs(3)).ok())
        .is_some()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_haptics::init())
        .plugin(tauri_plugin_deep_link::init())
        .setup(|app| {
            if is_server_reachable() {
                if let Some(webview) = app.get_webview_window("main") {
                    if let Ok(url) = OTA_URL.parse::<tauri::Url>() {
                        let _ = webview.navigate(url);
                    }
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
