# Case File #011: Apple AirTag (draft script v1, 19 Dec 2026)

li-human: 79.0 PASS (burstiness 74.9, specificity 73.9, slop 100, fingerprint 100, voice 71.4). Local heuristics, not GPTZero.

This is Adam. He's just landed in Lisbon, but his suitcase hasn't, and when he opens Find My, his AirTag shows the bag still sitting at Heathrow.

The tag has no GPS and no mobile signal.

What it does have is a tiny Bluetooth radio that sends out a faint ping every couple of seconds, loud enough for any iPhone walking past to hear.

A stranger's phone picks it up.

It adds its own location, locks the message so that only Adam's devices can open it, and passes it on to Apple without the stranger ever knowing.

Even Apple can't read it.

Apple says hundreds of millions of devices are part of the Find My network, so at a busy airport there's almost always a phone near that conveyor belt.

Once Adam gets close, a second chip takes over. It's called Ultra Wideband, and it shows an arrow on his screen pointing straight at the suitcase. On the new AirTag from 2026, that reaches up to 50 percent further.

Apple also had to plan for the darker side. If a tag that isn't yours starts travelling with you, your iPhone warns you and the tag plays a sound.

So Adam's suitcase was never really lost. A crowd of strangers helped him find it, and not one of them had a clue.

## Sources

- AirTag has no GPS; sends a Bluetooth signal that nearby Find My devices detect and relay to iCloud; anonymous and encrypted; hundreds of millions of devices; plays a sound and alerts you if an unknown AirTag travels with you: apple.com/airtag
- Finder devices encrypt their location to the tag's public key; only the owner's devices hold the private key; Apple cannot see the location: Apple Platform Security guide, 'Find My offline finding' (support.apple.com/guide/security/sec6cbc80fd0/web)
- New AirTag announced 26 Jan 2026: second-generation Ultra Wideband chip, Precision Finding up to 50% farther: Apple tech specs (support.apple.com/126203); MacRumors, 26 Jan 2026
- Lisbon and Heathrow are an illustrative scenario, not a real incident.
