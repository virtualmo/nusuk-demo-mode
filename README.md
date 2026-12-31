# Demo Mode – Hide My Details

A Chrome extension for **Nusuk Hajj** that hides your personal details on screen, so you can record a video or share your screen without showing them.

**No setup.** It reads your details from your own Nusuk profile and hides them on every Nusuk page, including the Almosafer flight booking inside Nusuk.

**Other websites:** it also tries on any site, spotting details by their labels ("Name", "Passport Number", "Date of Birth"…) and by pattern (IBAN, email, phone). It's built and tested for Nusuk, so on other sites check your screen before you share.

| Before | After |
|---|---|
| ![Before](docs/before.png) | ![After](docs/after.png) |

**What it hides:** your name (and your family members' names), passport number, date of birth, passport issue and expiry dates, IBAN, email, phone numbers, address, nationality and issuing country.

**Your details never leave your computer.** The extension only keeps them inside Chrome on your computer, so it knows what to hide. It sends nothing anywhere.

---

## Install (2 minutes)

**1. Download** [Demo-Mode.zip](../../raw/main/Demo-Mode.zip) and double-click it to unzip. You now have a folder called **Demo Mode**.

**2. Open Chrome** and type this in the address bar, then press Enter:

```
chrome://extensions
```

**3. Turn on "Developer mode"** (top right) ①, then click **Load unpacked** ②.

![Turn on Developer mode, then click Load unpacked](docs/1-developer-mode.png)

**4. Pick the "Demo Mode" folder** you unzipped and click **Select**. You'll see it in your list:

![Demo Mode in the extensions list](docs/2-loaded.png)

**5. Pin it** so it's easy to find: click the puzzle piece 🧩 at the top right of Chrome, then the pin 📌 next to **Demo Mode**.

That's it. 🎉

---

## Use it

1. Open Nusuk and sign in. Your details are swapped for **Demo Pilgrim**, **X0000000**, **01 Jan 1990** and so on.
2. Click the Demo Mode icon to turn it **on or off**. The icon shows **ON** while it's working.

<img src="docs/popup.png" width="300" alt="Demo Mode on/off switch">

- **Something not hidden?** Click the icon → **Hide something else** → type it exactly as it shows on the page → **Save**.
- **Shared computer?** Click **Forget what it found** when you're done.
- **Always watch your recording back before you share it.**

## Remove it

Go to `chrome://extensions` and click **Remove** on Demo Mode.
