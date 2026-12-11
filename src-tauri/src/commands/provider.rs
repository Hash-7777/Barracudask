// ==============================================================
// Provider bridge — for the providers that refuse a web page
//
// SambaNova and NVIDIA answer no request made from inside a web page:
// their servers send no permission for one, so the browser stops it before
// it is sent. The app sends those requests itself, here.
//
// The page names a provider and a route, never an address: the address is
// fixed in `endpoint` below, so this command cannot be pointed anywhere
// else. Redirects are not followed. The key and body are checked before
// anything is sent, and the reply is size-capped.
// ==============================================================

use serde::Serialize;
use std::io::Read;
use std::time::Duration;
use ureq::config::Config;
use ureq::tls::{TlsConfig, TlsProvider};
use ureq::Agent;

const MAX_BODY_BYTES: usize = 4 * 1024 * 1024;
const MAX_REPLY_BYTES: u64 = 8 * 1024 * 1024;
const MAX_KEY_CHARS: usize = 512;

fn endpoint(provider: &str, route: &str) -> Option<&'static str> {
    match (provider, route) {
        ("samba", "chat") => Some("https://api.sambanova.ai/v1/chat/completions"),
        ("samba", "models") => Some("https://api.sambanova.ai/v1/models"),
        ("nvidia", "chat") => Some("https://integrate.api.nvidia.com/v1/chat/completions"),
        ("nvidia", "models") => Some("https://integrate.api.nvidia.com/v1/models"),
        _ => None,
    }
}

fn check_key(key: &str) -> Result<(), String> {
    if key.is_empty() {
        return Err("no API key was given.".into());
    }
    if key.len() > MAX_KEY_CHARS {
        return Err("that API key is far longer than any provider's.".into());
    }
    // Printable ASCII only: a key can never carry a second header.
    if !key.bytes().all(|b| (0x21..=0x7e).contains(&b)) {
        return Err("that API key holds characters no key contains.".into());
    }
    Ok(())
}

fn check_body(route: &str, body: Option<&str>) -> Result<(), String> {
    match (route, body) {
        ("models", None) => Ok(()),
        ("models", Some(_)) => Err("asking for a model list sends no body.".into()),
        (_, None) => Err("a chat request needs a body.".into()),
        (_, Some(text)) => {
            if text.len() > MAX_BODY_BYTES {
                return Err("that request is larger than any chat request should be.".into());
            }
            match serde_json::from_str::<serde_json::Value>(text) {
                Ok(serde_json::Value::Object(_)) => Ok(()),
                _ => Err("a chat request must be one JSON object.".into()),
            }
        }
    }
}

#[derive(Serialize)]
pub struct BridgeReply {
    status: u16,
    body: String,
}

fn agent() -> Agent {
    let config = Config::builder()
        .tls_config(
            TlsConfig::builder()
                .provider(TlsProvider::NativeTls)
                .build(),
        )
        .max_redirects(0)
        .http_status_as_error(false)
        .timeout_connect(Some(Duration::from_secs(15)))
        .timeout_global(Some(Duration::from_secs(180)))
        .user_agent("Barracudask")
        .build();
    Agent::new_with_config(config)
}

fn send(url: &str, key: &str, body: Option<String>) -> Result<BridgeReply, String> {
    let auth = format!("Bearer {key}");
    let agent = agent();
    let result = match body {
        Some(json) => agent
            .post(url)
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .header("Authorization", &auth)
            .send(json),
        None => agent
            .get(url)
            .header("Accept", "application/json")
            .header("Authorization", &auth)
            .call(),
    };
    let mut response = result.map_err(|e| format!("could not reach the provider: {e}"))?;
    let status = response.status().as_u16();
    let mut text = String::new();
    response
        .body_mut()
        .as_reader()
        .take(MAX_REPLY_BYTES)
        .read_to_string(&mut text)
        .map_err(|e| format!("could not read the reply: {e}"))?;
    Ok(BridgeReply { status, body: text })
}

#[tauri::command]
pub async fn provider_bridge(
    provider: String,
    route: String,
    key: String,
    body: Option<String>,
) -> Result<BridgeReply, String> {
    let url = endpoint(&provider, &route)
        .ok_or("that provider or route is not one this app sends to.")?;
    check_key(&key)?;
    check_body(&route, body.as_deref())?;
    tauri::async_runtime::spawn_blocking(move || send(url, &key, body))
        .await
        .map_err(|e| format!("the request did not finish: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_fixed_addresses_are_known() {
        assert!(endpoint("samba", "chat").is_some());
        assert!(endpoint("nvidia", "models").is_some());
        assert!(endpoint("samba", "../other").is_none());
        assert!(endpoint("https://example.com", "chat").is_none());
    }

    #[test]
    fn a_key_cannot_carry_a_second_header() {
        assert!(check_key("abc\r\nX-Other: 1").is_err());
        assert!(check_key("").is_err());
        assert!(check_key("nvapi-abc_DEF-123").is_ok());
    }

    #[test]
    fn bodies_are_checked_per_route() {
        assert!(check_body("models", None).is_ok());
        assert!(check_body("models", Some("{}")).is_err());
        assert!(check_body("chat", Some("[1]")).is_err());
        assert!(check_body("chat", Some("{\"model\":\"m\"}")).is_ok());
        assert!(check_body("chat", None).is_err());
    }
}
