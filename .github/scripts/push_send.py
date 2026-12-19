"""바른몸 CRM 레슨 푸시 알림 발송기 (GitHub Actions에서 10분마다 실행).
Supabase push_due()로 보낼 목록을 받아 Web Push로 보내고 push_mark()로 기록한다.
필요한 저장소 비밀값: PUSH_TOKEN, VAPID_PRIVATE_KEY (없으면 아무것도 안 하고 끝남)."""
import json, os, sys, datetime as dt
import requests
from pywebpush import webpush, WebPushException

URL = 'https://dvdepgzrkqmckrjkzzkk.supabase.co/rest/v1/rpc/'
KEY = 'sb_publishable_0wu-z8CYmyPZyYn0uqZqMA_Pf6B4d-k'  # 공개 키(사이트 config.js와 같음)
TOK = os.environ.get('PUSH_TOKEN', '')
VAPID = os.environ.get('VAPID_PRIVATE_KEY', '')
APP = 'https://whghwls321-cmyk.github.io/barunmom-crm/?m'
KST = dt.timezone(dt.timedelta(hours=9))
WD = '월화수목금토일'

def rpc(fn, body=None):
    r = requests.post(URL + fn, json=body or {}, timeout=30,
                      headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'x-push-token': TOK})
    r.raise_for_status()
    return r.json() if r.text else None

def text(j):
    ts = dt.datetime.fromisoformat(j['ts']).astimezone(KST)
    now = dt.datetime.now(KST)
    days = (ts.date() - now.date()).days
    when = ('오늘' if days == 0 else '내일' if days == 1 else f'{ts.month}/{ts.day}({WD[ts.weekday()]})') + f' {ts:%H:%M}'
    left = ts - now
    h, m = int(left.total_seconds() // 3600), int(left.total_seconds() % 3600 // 60)
    gap = f'{h}시간 {m}분 뒤' if h else f'{m}분 뒤'
    what = j.get('type') or j.get('name') or '레슨'
    who = f" · 담당 {j['staff']}" if j.get('staff') else ''
    nm = f"{j['member']}님, " if j.get('member') else ''
    return {'title': f"{j.get('center') or '바른몸'} 레슨 알림",
            'body': f"{nm}{when} {what} 예약이 있어요 ({gap}){who}",
            'url': APP, 'tag': j['key'].rsplit(':', 1)[0]}

def main():
    if not TOK or not VAPID:
        print('PUSH_TOKEN / VAPID_PRIVATE_KEY 비밀값이 아직 없어요. 건너뜀.'); return
    due = rpc('push_due') or []
    sent, dead = [], []
    for j in due:
        msg = text(j); ok = False
        for sub in j.get('subs') or []:
            try:
                webpush(subscription_info=sub, data=json.dumps(msg, ensure_ascii=False), vapid_private_key=VAPID,
                        vapid_claims={'sub': 'mailto:noreply@barunmom.app'}, ttl=3600)
                ok = True
            except WebPushException as e:
                code = getattr(e.response, 'status_code', None)
                if code in (404, 410): dead.append(sub.get('endpoint'))
                print('실패', code, str(e)[:120])
        if ok: sent += j.get('all') or [j['key']]
        print(('보냄' if ok else '못 보냄'), j['key'], msg['body'][:40])
    if sent or dead:
        rpc('push_mark', {'keys': sent, 'dead': [d for d in dead if d]})
    print(f'대상 {len(due)}건, 보냄 {len(sent)}, 지운 구독 {len(dead)}')

if __name__ == '__main__':
    main()
