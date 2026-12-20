import { defineConfig } from "vitepress"
export default defineConfig({
  "title": "Vespar Docs",
  "description": "Official Vespar documentation",
  "base": "/Vespar/",
  "themeConfig": {
    "search": {
      "provider": "local"
    },
    "sidebar": [
      {
        "text": "Getting Started",
        "collapsed": false,
        "items": [
          {
            "text": "Home",
            "link": "/"
          },
          {
            "text": "Getting Started",
            "link": "/Getting-Started"
          },
          {
            "text": "Using Vespar",
            "link": "/Using-Vespar"
          }
        ]
      },
      {
        "text": "Features",
        "collapsed": false,
        "items": [
          {
            "text": "Favorites and Pinning",
            "link": "/Favorites-and-Pinning"
          },
          {
            "text": "Groups",
            "link": "/Groups"
          },
          {
            "text": "Sorting and Filtering",
            "link": "/Sorting-and-Filtering"
          },
          {
            "text": "Channel Management",
            "link": "/Channel-Management"
          },
          {
            "text": "Desktop Notifications",
            "link": "/Desktop-Notifications"
          },
          {
            "text": "Auto open",
            "link": "/Auto-open"
          },
          {
            "text": "Background Monitoring",
            "link": "/Background-Monitoring"
          }
        ]
      },
      {
        "text": "Configuration",
        "collapsed": false,
        "items": [
          {
            "text": "Appearance",
            "link": "/Appearance"
          },
          {
            "text": "Backup and Restore",
            "link": "/Backup-and-Restore"
          },
          {
            "text": "Privacy and Permissions",
            "link": "/Privacy-and-Permissions"
          }
        ]
      },
      {
        "text": "Support",
        "collapsed": false,
        "items": [
          {
            "text": "Updating Vespar",
            "link": "/Updating-Vespar"
          },
          {
            "text": "Troubleshooting",
            "link": "/Troubleshooting"
          },
          {
            "text": "FAQ",
            "link": "/Frequently-Asked-Questions"
          }
        ]
      }
    ],
    "nav": [
      {
        "text": "Releases",
        "link": "https://github.com/Nyxia-Code/Vespar/releases"
      }
    ],
    "socialLinks": [
      {
        "icon": "github",
        "link": "https://github.com/Nyxia-Code/Vespar"
      }
    ]
  }
})
