import{a0 as b,ad as f,a as p,a1 as k,j as e,a2 as i,I as m}from"./index-CxBP5lx4.js";import{m as v}from"./marked.esm-DKjyhwJX.js";const T=`# About Panelark

Panelark is an open source project for changing app screens without a new store release. Teams design on the web, connect screens with arrows and press Publish. A small library draws the result with native components.

## Why it exists

Small changes to an app take days: change the code, build, wait for review, then wait again until people update. Large companies built their own systems to avoid this. Panelark is one that any team can run.

## What it stands for

- **Native.** Real Compose components, not a web page in a frame.
- **Yours.** You run the server. Your customers' data never passes through it.
- **Safe.** Screens are signed data. There is no way to put code in one.
- **Honest.** The editor tells you what older apps will show before you publish.

## Who makes it

Panelark was started by Muhammad Sheraz Sadiq, a software engineer. The code is on [GitHub](https://github.com/msherazsadiq/Panelark), and help is welcome.

## The name

A panel is a piece of a screen. A lark is a small bird that is up early.
`,_=`# Acceptable use

Panelark can change an app that is already on people's phones. That needs trust, so there are a few rules.

## Do not publish

- Anything illegal where you or your users are.
- Screens that pretend to be another company, a bank, or the phone's own system.
- Forms that trick people into giving passwords, card numbers or codes.
- Content that sexualizes children, or that promotes violence or hatred against people.
- Changes that hide from app store reviewers what the app really does.

## Do not

- Try to get into other people's accounts or projects.
- Overload the server or go around its limits.
- Use an account to send spam.

## What happens

We may take a version offline, block a project or close an account. In serious cases this happens at once. If you think we were wrong, [tell us](/contact).

## Seen something?

[Report it](/contact) with the name of the app and what you saw.
`,P=`# Accessibility

Everyone should be able to use this site, the editor, and apps made with Panelark.

## This website

It works with a keyboard and with larger text, follows your light or dark setting, and stops animations when your device asks for that. We aim for level AA of the Web Content Accessibility Guidelines 2.2. It has not been checked by an outside expert.

## The editor

Everything except placing things by dragging can be done from the keyboard. Instead of dragging you can:

- press Enter on a component under **Add** to add it
- choose components in **Layers**
- move them with the arrow keys
- connect screens under **Actions**

The canvas is hard to use with a screen reader. **Layers** and the panel on the right are the better way.

## Apps made with Panelark

- Buttons, switches, tabs and headings are announced as what they are.
- Text follows the size people choose on their phone.
- Everything that can be tapped is at least 48 dp high, apart from what you make tappable yourself.
- The checker warns about pictures without a description.

Colors are your choice. Check that text can be read well, in light and dark.

## Something does not work for you?

[Tell us](/contact) what you tried and what you use, for example the name of your screen reader.
`,x=`# Contact

| You want to | Do this |
| --- | --- |
| Get help | Look in [Troubleshooting](/docs/troubleshooting) and [Questions](/docs/faq) first, then [open an issue](https://github.com/msherazsadiq/Panelark/issues) |
| Report a mistake in the editor, server or website | [Open an issue in Panelark](https://github.com/msherazsadiq/Panelark/issues) |
| Report a mistake in the mobile library | [Open an issue in Panelark-Mobile](https://github.com/msherazsadiq/Panelark-Mobile/issues) |
| Report a security problem | Do it in private. See [Security](/security) |
| Ask about the name or logo | See [Name and logo](/trademarks) |

## Make it easy to help

Say which version of Android or iOS, the library and the server you use. Copy the whole error message. Tell us what you did just before it happened.

Do not post passwords, API keys, or your customers' data.
`,j=`# Cookies

This site uses one cookie, and only after you sign in. That is why there is no cookie banner.

| Name | What for | How long |
| --- | --- | --- |
| \`panelark\` | Keeps you signed in. Scripts cannot read it, and it is not sent to other sites | 30 days, or until you sign out |

## What is kept in your browser

These stay on your computer and are never sent anywhere.

| What | Why |
| --- | --- |
| Light or dark | So the site looks the same next time |
| Widths of the editor's panels | The same |
| Which first steps you finished | So the guide does not start again |
| Demo projects | Only in the demo version of this site |

You can remove all of it in your browser's settings. If you block the cookie, you cannot sign in, but everything else works.
`,S=`# License

Panelark is free to use, also in commercial apps, under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). It covers the editor, the server, the format and the mobile library.

## In short

| You may | You have to | You may not expect |
| --- | --- | --- |
| Use it in any app or company | Keep the license and copyright notices | A warranty |
| Change it | Say in changed files that you changed them | Rights to the name and logo |
| Share or sell what you make | Include the NOTICE file if you share the code | That the authors pay for damage |

This is only a summary. The [full text](https://www.apache.org/licenses/LICENSE-2.0) is what counts.

## In your app

If your app has a list of open source licenses, add this:

> Panelark. Copyright 2026 Muhammad Sheraz Sadiq. Licensed under the Apache License, Version 2.0.

## Your designs

Screens, pictures and texts you make with Panelark are yours. The license covers the tool, not what you make with it.

## What it is built with

Panelark uses other open source projects, each under its own license. The main ones are React, React Flow, Vite, PGlite, Compose Multiplatform and Kotlin. The fonts Instrument Sans, Inter and JetBrains Mono are under the SIL Open Font License.
`,W=`# Privacy

What this website and server store, why, and how to have it removed. Last changed on 28 December 2026.

## Who is responsible

Whoever runs this server. Panelark is software that companies run themselves, so ask them if you want to know where it stands and who can reach it. The Panelark project does not receive any of it.

## What is stored

| What | Why | How long |
| --- | --- | --- |
| Your name and email | To sign you in and show who published what | Until you delete your account |
| Your password, as a hash that cannot be turned back | To check that it is you | The same |
| A sign-in code in a cookie | To keep you signed in | 30 days, or until you sign out |
| Your projects, versions and pictures | It is what the service is for | Until you delete them |
| Names of API keys and when they were last used | So you can manage them | Until you remove them |

Your network address is kept in memory for a short time, to slow down people who guess passwords. It is not saved.

## People who use your apps

An app that uses the library asks this server for screens. It sends the version of the app, the version of the library, whether it is Android or iPhone, and which components it can draw. The server stores that per app version, not per person. It does not receive a name, an account, a device number or a location. Like any website, it can see the network address of the request, but does not save it.

What people type in your app, and the data your app shows, go between the phone and your own backend. They do not come here. Your app needs its own privacy policy for that.

## What we do not do

There is no advertising, no analytics and no tracking on this site. Nothing is sold or shared. The fonts and scripts come from this server.

## Your rights

You can see and change your projects at any time and take a copy from the editor. **Delete account** in your [account settings](/account) removes your account and everything in it at once. Backups made by whoever runs the server can hold a copy a while longer.

Depending on where you live, you may also have the right to ask for a copy, to have mistakes corrected, or to complain to a data protection office.

## The live demo

In the demo version of this site, projects are kept only in your browser. Nothing is sent to a server.

## Questions

See [Contact](/contact).
`,A=`# Security

Found a weakness? Please report it in private, so it can be fixed before anyone uses it.

## How to report

1. Open the repository it is in: [Panelark](https://github.com/msherazsadiq/Panelark/security) or [Panelark-Mobile](https://github.com/msherazsadiq/Panelark-Mobile/security).
2. Choose **Report a vulnerability**.
3. Describe what you found, how to repeat it and what someone could do with it.

Please do not open a public issue, and do not test on servers or data that are not yours.

## What happens then

You get an answer within a week. When a fix is ready, it is published together with a note, and you are named if you want to be. There is no payment for reports.

## Which versions are fixed

The newest version of the server and the library.

To read how Panelark protects apps and accounts, see [Security in the documentation](/docs/security).
`,I=`# Terms of use

These terms cover this website and the Panelark server you are using through it. They were last changed on 28 December 2026.

## Who runs this

Panelark is software that anyone can run on their own server. The person or company that gave you this address runs this one, and is "we" on this page. If that is not the Panelark project, their own terms may apply too.

## Your account

You need to be old enough to agree to a contract where you live. Give a real email address, keep your password to yourself, and tell us if someone else got in. You are responsible for what happens in your account.

## What is yours

Your screens, pictures and texts stay yours. You allow us to store them, make copies and send them to phones, only to run the service for you. That ends when you delete them, apart from copies in backups, which disappear with time.

## What you may not do

Follow the [acceptable use rules](/acceptable-use). We can stop publishing, or close an account, when someone breaks them. When we can, we tell you first and give you time to fix it.

## App stores and your users

You decide what you publish and to whom. You make sure that your app follows the rules of the app stores, the law, and what you promised your users.

## No warranty

Panelark is free software. The service is provided as it is. We do not promise that it always works, never loses anything, or fits your purpose. Keep your own copy of anything important.

## What we are liable for

As far as the law allows, we are not liable for lost profit, lost data, or damage that follows from using or not being able to use the service. Nothing here takes away rights that the law says cannot be taken away.

## Ending

You can delete your account in your [account settings](/account) at any time. Installed apps keep showing the last screens they saved. We can end the service, and will give at least 30 days' notice when we can.

## Changes

If these terms change, the date at the top changes. For important changes we show a notice on this site before they apply.

The code itself is under the [Apache License 2.0](/license), which these terms do not change.

[Contact us](/contact) with questions.
`,C=`# Name and logo

The code is open source. The name "Panelark" and the bird logo are not part of that license, so that people can trust what carries them.

## You may

- Say that your app or service uses or works with Panelark.
- Use the name and logo in articles, talks, videos and courses about it.
- Share unchanged copies under the name Panelark.

## Ask first

- To use the name or logo for a changed version. Give yours its own name.
- To use "Panelark", or something easily mistaken for it, as the name of a product, company, domain or account.
- To sell things with the logo on them.

## Please do not

- Suggest that this project made or checked your product when it did not.
- Change the logo's shapes or colors.

## Other names

Android is a trademark of Google LLC. iPhone, iOS and Xcode are trademarks of Apple Inc. Kotlin is a trademark of the Kotlin Foundation. This project is not connected to them.
`,w=Object.assign({"../company/about.md":T,"../company/acceptable-use.md":_,"../company/accessibility.md":P,"../company/contact.md":x,"../company/cookies.md":j,"../company/license.md":S,"../company/privacy.md":W,"../company/security.md":A,"../company/terms.md":I,"../company/trademarks.md":C}),y=[{name:"Project",pages:["about","contact","license","trademarks","security"]},{name:"Legal",pages:["terms","privacy","cookies","acceptable-use","accessibility"]}],Y=o=>{var s;return((s=/^# (.+)/.exec(w[`../company/${o}.md`]??""))==null?void 0:s[1])??o};function M(){const{slug:o=""}=b(),s=f(),[a,h]=p.useState(!1),c=w[`../company/${o}.md`],[,l="",d=""]=/^# (.+)\n([\s\S]*)$/.exec(c??"")??[],g=p.useMemo(()=>v.parse(d,{async:!1}).replace(/<table>[\s\S]*?<\/table>/g,'<div class="tw">$&</div>'),[d]);if(k(l||"Not found"),!c)return e.jsxs("main",{className:"center",children:[e.jsx("h1",{children:"There is nothing here"}),e.jsx("p",{children:"The page may have moved."}),e.jsx(i,{className:"btn ink",to:"/",children:"Go to the start"})]});const r=y.find(n=>n.pages.includes(o));return e.jsx("div",{className:"docs comps",children:e.jsxs("div",{className:"dgrid two",children:[e.jsxs("button",{type:"button",className:"dmenu","aria-expanded":a,onClick:()=>h(!a),children:[e.jsx(m,{n:a?"close":"menu"}),a?"Close":"More pages"]}),e.jsx("aside",{className:`dside cside${a?" open":""}`,children:e.jsx("nav",{"aria-label":"About Panelark",children:y.map(n=>e.jsxs("section",{children:[e.jsx("b",{children:n.name}),e.jsx("ul",{children:n.pages.map(t=>e.jsx("li",{children:e.jsx(i,{to:`/${t}`,"aria-current":t===o?"page":void 0,onClick:()=>h(!1),children:Y(t)})},t))})]},n.name))})}),e.jsx("main",{className:"dmain",children:e.jsxs("article",{children:[e.jsxs("p",{className:"crumb",children:[e.jsx(i,{to:"/",children:"Start"}),e.jsx(m,{n:"right",s:12}),r==null?void 0:r.name]}),e.jsx("h1",{children:l}),e.jsx("div",{className:"prose",onClick:n=>{var u;const t=(u=n.target.closest("a"))==null?void 0:u.getAttribute("href");t!=null&&t.startsWith("/")&&!n.metaKey&&!n.ctrlKey&&(n.preventDefault(),s(t))},dangerouslySetInnerHTML:{__html:g}})]})})]})})}export{M as default};
