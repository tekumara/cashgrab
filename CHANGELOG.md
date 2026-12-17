# Changelog

## [0.0.2](https://github.com/tekumara/cashgrab/compare/v0.0.1...v0.0.2) (2026-12-17)


### Features

* add ASB balances scraping ([2775bd5](https://github.com/tekumara/cashgrab/commit/2775bd5f93c16c6eca12fa67cf5506a7637366d3))
* add ASB home loans scraper ([3b19d88](https://github.com/tekumara/cashgrab/commit/3b19d88ae2337883dfc25c31774f032d76e91ddf))
* add ASB statement downloads ([0a8881f](https://github.com/tekumara/cashgrab/commit/0a8881f945892e38d3193674a2f962628a3e3deb))
* add dodo invoice downloader ([2ae8889](https://github.com/tekumara/cashgrab/commit/2ae888910722082e5002c5477fea182ae1e48faa))
* add paged St.George HTML transaction extractor ([b5833a7](https://github.com/tekumara/cashgrab/commit/b5833a723c15aff6b99f5c3d7bcb37a2cc91682b))
* derive St.George payee and notes columns ([b65abde](https://github.com/tekumara/cashgrab/commit/b65abde73538d8a19192eff7a3be2b66a5020f23))
* remove St George HTML extractor ([5efaba2](https://github.com/tekumara/cashgrab/commit/5efaba27d14dfd9b180870ffcd8520ff1ca78c4c))
* show account number in ASB balances ([cf4b50e](https://github.com/tekumara/cashgrab/commit/cf4b50e5608f46f75c80d999cfeeb727f7f47339))


### Bug Fixes

* require explicit ASB statement date flags ([b13bd0a](https://github.com/tekumara/cashgrab/commit/b13bd0abedac9d065a034283ac2979ec1ae70e5a))


### Tests

* document St.George whitespace normalization ([880c643](https://github.com/tekumara/cashgrab/commit/880c643d418b0cd491ab7c0dd0562c543a5dc05a))

## [0.0.1](https://github.com/tekumara/cashgrab/compare/v0.0.0...v0.0.1) (2026-04-05)


### Features

* accept YYYY-MM-DD for transaction date inputs ([44f7408](https://github.com/tekumara/cashgrab/commit/44f7408137954bd842188b7e7e6c320dc8022481))
* open St.George login page when logged out ([b7a4482](https://github.com/tekumara/cashgrab/commit/b7a4482b41a0996739332b3bc9f2f1ceb2ff911a))
* report bankwest qif transaction count ([433539c](https://github.com/tekumara/cashgrab/commit/433539c2b5e15c15d6321de6c64cde45dceadd66))
* report St.George transaction count after export ([72c3095](https://github.com/tekumara/cashgrab/commit/72c3095da6abf33b048075c4189319c642333a45))


### Bug Fixes

* accept DD-MM-YYYY dates and remove double-normalisation error in st-george transactions ([ef4187c](https://github.com/tekumara/cashgrab/commit/ef4187cf1a89b465707f86b8b8fe5cfb953d7e6d))
* allow bankwest custom date re-normalization ([987c0c8](https://github.com/tekumara/cashgrab/commit/987c0c882acadedc6257a3dbf92ddb162b38d4a5))
* open bankwest login when session expires ([bbe621a](https://github.com/tekumara/cashgrab/commit/bbe621aa047c4922d24fdf8bc5e69867210ff4ea))
* parse malformed St.George CSV exports ([bc3a876](https://github.com/tekumara/cashgrab/commit/bc3a87652e85487d440e5c4ca6492e7201efd123))
* prime St.George transaction history before export ([a28e7d5](https://github.com/tekumara/cashgrab/commit/a28e7d5364128b1db71721e16ecaa71323986f65))
* remove delay after script has completed ([39bedf1](https://github.com/tekumara/cashgrab/commit/39bedf19a58ffdc3e0a21d8ea7af81d5eea5ce5a))


### Builds

* add release please ([8588847](https://github.com/tekumara/cashgrab/commit/85888477cd5b72c8f7939b2b60be6b19879c1434))
* configure npm trusted publisher ([3336822](https://github.com/tekumara/cashgrab/commit/3336822e931b763ab096bbdb9d3416ef4af1dd49))
* mark GitHub release as latest after npm publish ([d3469d4](https://github.com/tekumara/cashgrab/commit/d3469d421449040a6dcc12e5bfba37d2e8f75964))
