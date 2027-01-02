#!/bin/bash
# Uses the finished container the way Unraid does. Runs on GitHub.
# server/test/container.sh <image> <version> [installer]
set -eo pipefail
image=$1; version=$2; installer=${3:+$(realpath "$3")}
cd "$(dirname "$0")/.."; work=$(mktemp -d)
say() { echo; echo "== $*"; }
trap 'code=$?; [ $code = 0 ] || for c in Cards Old; do docker logs $c 2>&1 | tail -40 || true; done; kill $fake 2>/dev/null || true; exit $code' EXIT
node test/fake.mjs 9100 http://172.17.0.1:9100 & fake=$!

# Unraid's shared folders are a virtual drive (FUSE), so the collection is on one here too.
command -v bindfs > /dev/null || { sudo apt-get -qq update; sudo apt-get -qq install -y bindfs > /dev/null; }
mkdir -p "$work/disk" "$work/share" "$work/config"; sudo chown 99:100 "$work"/disk "$work/config"; sudo bindfs -o allow_other "$work/disk" "$work/share"
run() { docker run -d --name "$1" -p "$2:21993" -v "$work/share:/data" -v "${3:-$work/config}:/config" -e SCRYFALL=http://172.17.0.1:9100 -e SYMBOLS=http://172.17.0.1:9100/symbols -e RATES=http://172.17.0.1:9100/rates -e LEAST_CARDS=5 "$image" > /dev/null; }
ready() { for _ in $(seq 60); do curl -fsS "http://127.0.0.1:$1/health" > /dev/null 2>&1 && return; sleep 0.5; done; echo "Doesn't start"; return 1; }
run Cards 21993; ready 21993

say "The first login: open at home, and with a code through a proxy, also one that hides who is asking"
me=$(hostname -I | awk '{print $1}')
for at in 127.0.0.1 "$me" 172.17.0.1; do curl -fsS "http://$at:21993/api/state" | grep '"first":true,"code":false' > /dev/null; done
curl -fsS -H "Host: Tower.local:21993" http://127.0.0.1:21993/api/state | grep '"code":false' > /dev/null
curl -fsS -H "Host: cards.example.com" http://127.0.0.1:21993/api/state | grep '"code":true' > /dev/null
printf 'events {} http { server { listen 80; location / { proxy_pass http://172.17.0.1:21993; %s } } }' 'proxy_set_header Host $http_host; proxy_set_header X-Forwarded-For $remote_addr;' > "$work/told.conf"
printf 'events {} http { server { listen 80; location / { proxy_pass http://172.17.0.1:21993; %s } } }' 'proxy_set_header Host $http_host;' > "$work/silent.conf"
for p in told silent; do docker run -d --name "$p" -p 8$([ $p = told ] && echo 1 || echo 2)80:80 -v "$work/$p.conf:/etc/nginx/nginx.conf:ro" nginx:alpine > /dev/null; done; sleep 3
for port in 8180 8280; do curl -fsS -H "Host: cards.example.com" "http://127.0.0.1:$port/api/state" | grep '"code":true' > /dev/null
  [ "$(curl -s -o /dev/null -w '%{http_code}' -H "Host: cards.example.com" -H 'X-Deckbeard: 1' -H 'Content-Type: application/json' -d '{"name":"Thief","password":"a long enough password"}' "http://127.0.0.1:$port/api/first")" = 403 ]; done
docker rm -f told silent > /dev/null

say "A proxy on another server, with https all the way: the same port, and only http changed to https"
# The same as Nginx Proxy Manager sends, with a certificate for the visitors too.
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=cards.example.com -keyout "$work/visitor.key" -out "$work/visitor.pem" 2> /dev/null; chmod 644 "$work/visitor.key"
cat > "$work/safe.conf" <<'CONF'
events {} http { server { listen 443 ssl; server_name cards.example.com; ssl_certificate /v.pem; ssl_certificate_key /v.key;
  location / { proxy_set_header Host $host; proxy_set_header X-Forwarded-Scheme $scheme; proxy_set_header X-Forwarded-Proto $scheme; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Real-IP $remote_addr; proxy_pass https://172.17.0.1:21993; } } }
CONF
docker run -d --name safe -p 8443:443 -v "$work/safe.conf:/etc/nginx/nginx.conf:ro" -v "$work/visitor.pem:/v.pem:ro" -v "$work/visitor.key:/v.key:ro" nginx:alpine > /dev/null; sleep 3
visit() { curl -fsSk --resolve cards.example.com:8443:127.0.0.1 "https://cards.example.com:8443$1" "${@:2}"; }
visit / | grep -i deckbeard > /dev/null; visit /api/state | grep '"first":true,"code":true' > /dev/null; for _ in $(seq 20); do visit /wizard.webp -o /dev/null; done
# What travels between the proxy and here: nothing of it can be read.
echo | openssl s_client -connect 172.17.0.1:21993 2> /dev/null | openssl x509 -noout -subject -dates -ext subjectAltName,basicConstraints,keyUsage | tee /dev/stderr | grep 'CN *= *Deckbeard' > /dev/null
[ "$(sudo stat -c '%U %a' "$work/config/https.pem" | sed 's/.* //')" = 600 ]; [ "$(sudo stat -c %u "$work/config/https.pem")" = 99 ]
docker rm -f safe > /dev/null; ready 21993

say "Its clock follows the time zone that Unraid gives it"
docker run --rm -e TZ=Asia/Tokyo --entrypoint node "$image" --no-warnings -e 'import("/deckbeard/app/store.js").then(({ here }) => console.log(here("2027-01-01 15:30:00")))' | grep "day: '2027-01-02', time: '00:30'"

say "In a real browser. At the same time in Firefox, with cards of its own: clicking and dragging never marks a card"
mkdir -p "$work/marks/data" "$work/marks/config"; sudo chown 99:100 "$work"/marks/*; docker run -d --name Marks -p 21995:21993 -v "$work/marks/data:/data" -v "$work/marks/config:/config" -e SCRYFALL=http://172.17.0.1:9100 -e SYMBOLS=http://172.17.0.1:9100/symbols -e RATES=http://172.17.0.1:9100/rates -e LEAST_CARDS=5 "$image" > /dev/null; ready 21995
node test/marks.mjs http://127.0.0.1:21995/ > "$work/marks.txt" 2>&1 & marks=$!
node test.mjs "$version" $installer
wait $marks || { cat "$work/marks.txt"; docker logs Marks 2>&1 | tail -20; exit 1; }; cat "$work/marks.txt"; docker rm -f Marks > /dev/null

say "It doesn't run as root, and its files belong to Unraid's ordinary user"
[ "$(docker exec Cards sh -c "awk '/^Uid/{print \$2,\$3}' /proc/1/status")" = "99 99" ]
[ -z "$(sudo find "$work/disk" "$work/config" ! -uid 99)" ]
[ -z "$(sudo find "$work/disk" -perm /007 -type f)" ]

say "A second Deckbeard can't use the same collection"
mkdir "$work/other"; run Second 21994 "$work/other"; ready 21994
curl -fsS http://127.0.0.1:21994/api/state | grep '"kind":"busy"'; docker rm -f Second > /dev/null

say "Stopped hard 12 times while it saves: nothing that was saved is gone"
node test/hammer.mjs Cards

say "A lost phone and a forgotten password, in the console"
docker exec Cards deckbeard 2fa-off | grep "off for Merlin"
docker exec Cards deckbeard new-password Merlin | grep -E '[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}'

say "A new container (an update) keeps everything"
docker stop -t 10 Cards > /dev/null; [ "$(docker inspect Cards --format '{{.State.ExitCode}}')" = 0 ]; docker rm Cards > /dev/null
run Cards 21993; ready 21993
curl -fsS http://127.0.0.1:21993/api/state | grep '"first":false'
docker rm -f Cards > /dev/null

sudo umount "$work/share"; new=$image
for old in 0.1.0 "${OLD:-0.1.3}"; do # the first one with cards, and the one that most people update from
say "Updating the real $old with cards in it: every card is still there, and it made a copy first"
image=ghcr.io/gettic/deckbeard:$old; work=$(mktemp -d); mkdir "$work/share" "$work/config"; sudo chown 99:100 "$work/share" "$work/config"
go() { curl -fsS -b "$work/jar" -c "$work/jar" -H 'X-Deckbeard: 1' -H 'Content-Type: application/json' "http://127.0.0.1:21995/api/$1" ${2:+-d "$2"}; }
run Old 21995; ready 21995
for _ in $(seq 60); do go state | grep '"state":"ready"' > /dev/null && break; sleep 1; done
code=$(docker logs Old 2>&1 | grep -oE '\b[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}\b' | tail -1)
go first "{\"code\":\"$code\",\"name\":\"Merlin\",\"password\":\"a long enough password\"}" > /dev/null
for kind in '1","finish":"nonfoil","condition":"NM","quantity":4' '5","finish":"foil","condition":"PL","quantity":2' '8","finish":"nonfoil","condition":"NM","quantity":1'; do go cards "{\"lang\":\"en\",\"printing\":\"00000000-0000-4000-8000-00000000000$kind}" > /dev/null; done
before=$(go cards | jq -S '[.rows[]|[.name,.finish,.condition,.quantity,.price]]')
# 0.1.0 didn't know yet what you paid, so there all 7 cards have no price. Later versions know it, and it has to stay the same.
paid() { go money | jq -cS '[.cards,.spent,.worth,.spentfor,.beganfor,.packed,.rest,(.purchases|length)]'; }
if [ "$old" = 0.1.0 ]; then money=""; else money=$(paid); echo "Before: $money"; fi; docker stop -t 10 Old > /dev/null; docker rm Old > /dev/null
image=$new; run Old 21995; ready 21995
for _ in $(seq 60); do go state | grep '"state":"ready"' > /dev/null && break; sleep 1; done
[ "$(go cards | jq -S '[.rows[]|[.name,.finish,.condition,.quantity,.price]]')" = "$before" ]; echo "The cards are the same"; echo "After: $(paid)"
if [ "$old" = 0.1.0 ]; then [ "$(go money | jq -c '[.cards,.rest]')" = "[7,7]" ]; else [ "$(paid)" = "$money" ]; fi; docker exec Old sh -c 'ls -l /data/before-update-*.db' | tee /dev/stderr | awk '$5 > 0 { ok = 1 } END { exit !ok }'
docker rm -f Old > /dev/null
done
