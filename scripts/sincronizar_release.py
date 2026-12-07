import json
import re
import subprocess
import sys
from pathlib import Path

REPO = "ThalyssR/EGC-Launcher"
BASE = f"https://github.com/{REPO}/releases/download/"
SHA = re.compile(r"[a-fA-F0-9]{64}")
VERSION = re.compile(r"\d+\.\d+\.\d+")


def gh_json(*args):
    return json.loads(subprocess.check_output(["gh", *args], text=True, encoding="utf-8"))


def selecionar(releases):
    candidatos = []
    for release in releases:
        if release.get("draft") or release.get("prerelease") or not release.get("published_at"):
            continue
        tag = release.get("tag_name", "")
        if not re.fullmatch(r"[A-Za-z0-9._-]+", tag):
            continue
        tag_version = tag[1:] if tag.startswith("v") and VERSION.fullmatch(tag[1:]) else None
        for asset in release.get("assets", []):
            if asset.get("state") != "uploaded" or type(asset.get("size")) is not int or asset["size"] <= 0:
                continue
            name = asset.get("name", "")
            legacy = re.fullmatch(r"EGC\.Launcher\.(\d+\.\d+\.\d+)\.exe", name)
            version = legacy.group(1) if legacy else tag_version
            if not version or (not legacy and name not in ("EGC-Launcher.exe", "EGC.Launcher.exe")):
                continue
            if tag_version and version != tag_version:
                continue
            if asset.get("browser_download_url") != BASE + tag + "/" + name:
                continue
            prioridade = 2 if name == "EGC-Launcher.exe" else 1 if not legacy else 0
            candidatos.append((tuple(map(int, version.split("."))), prioridade, release["published_at"], version, release, asset))
    if not candidatos:
        raise ValueError("Nenhuma release publica valida com instalador oficial.")
    _, _, _, version, release, asset = max(candidatos, key=lambda item: item[:3])
    return version, release, asset


def montar_config(version, release, asset, manifest=None):
    digest = (asset.get("digest") or "").removeprefix("sha256:")
    if not SHA.fullmatch(digest):
        digest = ""
    if asset["name"] == "EGC-Launcher.exe":
        if not isinstance(manifest, dict):
            raise ValueError("Manifesto oficial egc-release.json ausente.")
        installer = manifest.get("installer", {})
        if (manifest.get("repository") != REPO or manifest.get("channel") != "public"
                or manifest.get("version") != version
                or installer.get("url") != asset["browser_download_url"]
                or installer.get("size") != asset["size"]
                or not isinstance(installer.get("sha256"), str)
                or not SHA.fullmatch(installer["sha256"])):
            raise ValueError("Manifesto nao corresponde a release publica.")
        sha = installer["sha256"].lower()
        if digest and digest.lower() != sha:
            raise ValueError("SHA-256 do manifesto diverge da release.")
        digest = sha
    return {
        "version": version,
        "available": True,
        "downloadUrl": asset["browser_download_url"],
        "size": f"{asset['size'] / 1048576:.1f}".replace(".", ",") + " MiB",
        "sha256": digest.lower(),
    }


def main():
    pages = gh_json("api", "--paginate", "--slurp", f"repos/{REPO}/releases?per_page=100")
    version, release, asset = selecionar([item for page in pages for item in page])
    manifest = None
    if asset["name"] == "EGC-Launcher.exe":
        if not any(a.get("name") == "egc-release.json" and a.get("state") == "uploaded" for a in release["assets"]):
            raise ValueError("Release mais recente nao possui egc-release.json.")
        manifest = gh_json("release", "download", release["tag_name"], "--repo", REPO,
                           "--pattern", "egc-release.json", "--output", "-")
    config = montar_config(version, release, asset, manifest)
    output = Path(sys.argv[1])
    output.write_text("window.EGC_RELEASE = " + json.dumps(config, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
    print(f"Versao publica {version} | {config['size']} | {config['downloadUrl']}")


if __name__ == "__main__":
    main()
