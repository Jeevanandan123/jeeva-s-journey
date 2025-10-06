This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

---

## Authentication (Google & Apple) Setup

This project includes Google Sign-In and Sign in with Apple, with secure session storage using AsyncStorage (metadata) and EncryptedStorage (tokens).

Prereqs:
- iOS requires Xcode 16.1+ (upgrade Xcode if Pod install fails).
- Create OAuth credentials in Google Cloud Console and add iOS URL schemes.
- Enable "Sign in with Apple" capability in Xcode and your Apple Developer account.

1) Install native dependencies
- Already installed via npm. For iOS, after upgrading Xcode to 16.1+, run:

```
# from project root
npx pod-install
```

2) Configure client IDs
- Edit `src/config/credentials.js` and set:
  - `GOOGLE_WEB_CLIENT_ID` — Web OAuth 2.0 Client ID (used on Android and for tokens)
  - `GOOGLE_IOS_CLIENT_ID` — iOS Client ID (optional, but recommended for iOS)

3) iOS: Add Google URL scheme
- Open `ios/journey.xcworkspace` in Xcode
- Select the app target > Info > URL Types > Add URL scheme with your REVERSED_CLIENT_ID from your GoogleService-Info.plist (or derived from your iOS client id)
- Example placeholder: `com.googleusercontent.apps.XXXXXXXXXXXX-XXXXXXXXXXXX`

4) iOS: Enable Apple Sign-In capability
- In Xcode, select your app target > Signing & Capabilities > + Capability > "Sign In with Apple"

5) Android: Google Sign-In configuration
- No Manifest change is required for basic sign-in.
- Ensure you use the Web Client ID in `credentials.js`.
- If you need server auth codes, configure SHA-1/256 signing cert fingerprints in Google Cloud Console.

6) Run the app

```
# Start Metro
npm start

# In a new terminal
npm run android
# or
npm run ios
```
Apk link 
https://drive.google.com/file/d/1R_jPOzfVjBTD207OFO2gyS0h3Gyz5JCW/view?usp=sharing

7) Security notes
- Tokens are stored securely with `react-native-encrypted-storage`.
- Non-sensitive session metadata (provider, timestamp) is stored in AsyncStorage.
- Never commit real client IDs or secrets to source control.
