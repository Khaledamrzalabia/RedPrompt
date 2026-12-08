1. (20) /search?q= is echoed back. Where does your input land — inside an attribute? inside a <script> string?
2. (35) Break out of the context. Attribute: `"> ...`. Script string: `"; ... //`. Then add your code.
3. (50) You can't see the flag — the bot can. Report a /search link whose payload sends document.cookie to /collect?c=..., then read what leaked.
