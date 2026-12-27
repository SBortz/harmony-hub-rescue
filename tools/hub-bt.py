#!/usr/bin/env python3
"""hub-bt.py -- talk to a Harmony Hub over classic Bluetooth (RFCOMM).

Run this on the machine that has the Bluetooth adapter. It needs only Python 3 and a Linux
kernel with AF_BLUETOOTH sockets -- no BlueZ tools, no pairing. Run it as root (it brings the
adapter up). The hub must be in pairing mode
(press its pair button; the LED blinks).

Protocol:
  service UUID 7e220001-04c0-4909-bd23-665c48550a83, unencrypted RFCOMM, device name "HarmonyHub"
  frame = FF 08 00 01 01 02 01 + length, then the JSON request:
      length <= 62 bytes:  one byte  (0x80 | len)
      length  > 62 bytes:  two bytes (0xC0 | (len>>8)), (len & 0xFF)

Commands the hub answers over Bluetooth:
  bt.nonce            -> the one-time nonce used to encrypt setup commands (see hub-crypt.mjs)
  wifi.networks       -> nearby Wi-Fi networks
  wifi.connect        -> join a Wi-Fi network (data: ssid/password/encryption)
  connect.ping, rf.info, setup.account?getProvisionInfo, setup.account?provision

Usage:
  hub-bt.py <bt-addr> up                                 bring the adapter up
  hub-bt.py <bt-addr> sdp                                find the RFCOMM channel via SDP
  hub-bt.py <bt-addr> cmd <channel|auto> '<json>' [sec]  send one command

Note: the hub tends to close the Bluetooth link after the first bt.nonce reply, so read the
nonce once and reuse it for the whole provisioning run.
"""
import fcntl, json, re, socket, struct, sys, time

UUID = bytes.fromhex("7e22000104c04909bd23665c48550a83")
HCIDEVUP = 0x400448C9


def hci_up(dev=0):
    s = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_RAW, socket.BTPROTO_HCI)
    try:
        fcntl.ioctl(s.fileno(), HCIDEVUP, dev)
        print("hci%d up" % dev, file=sys.stderr)
    except OSError as e:
        if e.errno == 114:  # EALREADY
            print("hci%d already up" % dev, file=sys.stderr)
        else:
            raise
    finally:
        s.close()


def sdp_channel(addr):
    """ServiceSearchAttributeRequest for the Harmony UUID -> RFCOMM channel number."""
    s = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_SEQPACKET, socket.BTPROTO_L2CAP)
    s.settimeout(15)
    s.connect((addr, 1))  # PSM 1 = SDP
    pattern = b"\x35\x11\x1c" + UUID              # data element seq, one UUID128
    attrs = b"\x35\x05\x0a\x00\x00\xff\xff"       # all attributes 0x0000..0xffff
    cont = b"\x00"
    data = b""
    tid = 1
    while True:
        params = pattern + struct.pack(">H", 0xFFFF) + attrs + cont
        s.send(struct.pack(">BHH", 0x06, tid, len(params)) + params)
        r = s.recv(4096)
        pdu = r[0]
        if pdu != 0x07:
            raise RuntimeError("SDP error, PDU 0x%02x: %s" % (pdu, r.hex()))
        n = struct.unpack(">H", r[5:7])[0]
        data += r[7:7 + n]
        clen = r[7 + n]
        if clen == 0:
            break
        cont = r[7 + n:8 + n + clen]
        tid += 1
    s.close()
    m = re.search(b"\x19\x00\x03\x08(.)", data, re.S)  # RFCOMM protocol descriptor + channel
    return (m.group(1)[0] if m else None), data


def frame(js):
    n = len(js)
    if n <= 62:
        return bytes([0xFF, 8, 0, 1, 1, 2, 1, 0x80 | (n & 63)]) + js
    return bytes([0xFF, 8, 0, 1, 1, 2, 1, 0xC0 | ((n >> 8) & 63), n & 0xFF]) + js


def cmd(addr, channel, js, timeout=60):
    s = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
    s.settimeout(20)
    s.connect((addr, channel))
    s.send(frame(js.encode()))
    buf = b""
    end = time.time() + timeout
    s.settimeout(2)
    while time.time() < end:
        try:
            part = s.recv(4096)
        except socket.timeout:
            if buf:
                txt = buf.decode("utf-8", "replace")
                i = txt.find("{")
                if i >= 0:
                    try:
                        json.loads(txt[i:txt.rfind("}") + 1])
                        break
                    except ValueError:
                        pass
            continue
        if not part:
            break
        buf += part
    s.close()
    return buf


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(2)
    addr, what = sys.argv[1], sys.argv[2]
    hci_up()
    if what == "up":
        pass
    elif what == "sdp":
        ch, _ = sdp_channel(addr)
        print("RFCOMM channel:", ch)
    elif what == "cmd":
        ch = sys.argv[3]
        if ch == "auto":
            ch, _ = sdp_channel(addr)
            print("RFCOMM channel (SDP):", ch, file=sys.stderr)
        raw = cmd(addr, int(ch), sys.argv[4], float(sys.argv[5]) if len(sys.argv) > 5 else 60)
        txt = raw.decode("utf-8", "replace")
        i = txt.find("{")
        print(txt[i:txt.rfind("}") + 1] if i >= 0 else "RAW: " + raw.hex())
    else:
        print(__doc__)
        sys.exit(2)
