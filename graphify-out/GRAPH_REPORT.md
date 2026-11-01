# Graph Report - toolkit  (2026-11-01)

## Corpus Check
- 73 files · ~49,207 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .wasm 1, .css 1)

## Summary
- 3494 nodes · 8723 edges · 164 communities (77 shown, 87 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 32 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1ddca1b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- pdf.worker.min.mjs
- OptionObject
- Dict
- XFAObjectArray
- TemplateNamespace
- ConfigNamespace
- shadow
- StringObject
- XFAObject
- .get
- PartialEvaluator
- LocaleSetNamespace
- .compile
- Option01
- ContentObject
- .getBytes
- .getTextContent
- Word64
- getStringOption
- .has
- XhtmlObject
- Text
- .put
- .push
- IntegerObject
- ChunkedStream
- ConnectionSetNamespace
- .compileGlyph
- Parser
- FormatError
- CFFCompiler
- package.json
- downloadFile
- ExclGroup
- unreachable
- tools.spec.ts
- .success
- CFFParser
- readBit
- .toString
- ot
- dependencies
- .onSymbolDictionary
- .nextChar
- XMLParserBase
- App.tsx
- SplitPDF.tsx
- Value
- PDFImage
- ToolLayout.tsx
- .[jr]
- .convert
- find
- ._getPageIndex
- ChunkedStreamManager
- Glyph
- .constructor
- BasePdfManager
- SimpleDOMNode
- JPGToPDF.tsx
- .add
- compilerOptions
- Jbig2Stream
- .process
- Lexer
- PDFWorkerStreamReader
- Builder
- Stream
- .checkAndRepair
- .parse
- TextMeasure
- ._bindElement
- LabCS
- PaperForge — 100% Client-Side Personal PDF Suite
- .execute
- MessageHandler
- .constructor
- XmlObject
- PostScriptParser
- MergePDF.tsx
- LocalPdfManager
- info
- NullOptimizer
- AlternateCS
- CalRGBCS
- .wrap
- ColorSpace
- PageSet
- Template
- HTMLResult
- JpegImage
- AppearanceStreamEvaluator
- setupDoc
- GlobalImageCache
- processSegment
- XFAFactory
- Datasets
- JpegStream
- Util
- Ui
- ._bindItems
- CFFStrings
- Color
- Image
- template_Pattern
- HuffmanTable
- MetadataParser
- Variables
- Certificates
- XFAAttribute
- compilerOptions
- Feature Status & Implementation Matrix
- addHTML
- AnnotationBorderStyle
- IndexedCS
- readFileBytes
- Common
- LabelPrinter
- BaseShading
- CalGrayCS
- clearGlobalCaches
- CFFFont
- StateManager
- DeviceRgbCS
- PageArea
- xdp_Xdp
- ArithmeticDecoder
- Root
- DeviceGrayCS
- Ref
- signature_Signature
- Stylesheet
- Traverse
- Border
- TemplateCache
- EvalState
- ImageEdit
- Linear
- Desc
- Occur
- Overflow
- Radial
- Solid
- DigestMethods
- Encodings
- Encryption
- Equate
- Event
- DateTimeEdit
- Execute
- Hyphenation
- KeyUsage
- Line
- NumericEdit
- Oids
- Name
- PasswordEdit
- Reasons
- Rectangle
- SubjectDNs
- TimeStamp
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `XFAObject` - 206 edges
2. `warn()` - 164 edges
3. `ConfigNamespace` - 141 edges
4. `TemplateNamespace` - 115 edges
5. `shadow()` - 93 edges
6. `FormatError` - 88 edges
7. `getStringOption()` - 85 edges
8. `XFAObjectArray` - 66 edges
9. `StringObject` - 49 edges
10. `PartialEvaluator` - 47 edges

## Surprising Connections (you probably didn't know these)
- `ProcessingSuccess()` --calls--> `formatFileSize()`  [EXTRACTED]
  src/components/processing/ProcessingSuccess.tsx → src/utils/formatFileSize.ts
- `AddPageNumbers()` --calls--> `parsePageRangeString()`  [EXTRACTED]
  src/pages/AddPageNumbers.tsx → src/services/pdf/split.ts
- `AddPageNumbers()` --calls--> `downloadFile()`  [EXTRACTED]
  src/pages/AddPageNumbers.tsx → src/utils/download.ts
- `AddTextPDF()` --calls--> `parsePageRangeString()`  [EXTRACTED]
  src/pages/AddTextPDF.tsx → src/services/pdf/split.ts
- `AddTextPDF()` --calls--> `downloadFile()`  [EXTRACTED]
  src/pages/AddTextPDF.tsx → src/utils/download.ts

## Import Cycles
- None detected.

## Communities (164 total, 87 thin omitted)

### Community 0 - "pdf.worker.min.mjs"
Cohesion: 0.01
Nodes (159): a, Aa, ai, Ar, As, ba, Bi, bidi() (+151 more)

### Community 1 - "OptionObject"
Cohesion: 0.02
Nodes (36): ADBE_JSConsole, ADBE_JSDebugger, Attributes, AutoSave, config_Validate, Conformance, Destination, DigestMethod (+28 more)

### Community 2 - "Dict"
Cohesion: 0.05
Nodes (18): ButtonWidgetAnnotation, codePointIter(), DefaultAppearanceEvaluator, Dict, ErrorFont, escapeString(), FakeUnicodeFont, FreeTextAnnotation (+10 more)

### Community 3 - "XFAObjectArray"
Cohesion: 0.02
Nodes (30): Agent, CalendarSymbols, Config, config_FontInfo, ConnectionSet, CurrencySymbols, Data, DatePatterns (+22 more)

### Community 4 - "TemplateNamespace"
Cohesion: 0.03
Nodes (24): AppearanceFilter, Assist, Barcode, Bind, BindItems, Bookend, Calculate, Comb (+16 more)

### Community 5 - "ConfigNamespace"
Cohesion: 0.02
Nodes (27): Acrobat7, Cache, Compression, config_Encryption, config_Message, config_Script, config_Template, ConfigNamespace (+19 more)

### Community 6 - "shadow"
Cohesion: 0.05
Nodes (18): Catalog, appendIfJavaScriptDict(), createValidAbsoluteUrl(), DatasetReader, decodeString(), FeatureTest, fetchDest(), fetchRemoteDest() (+10 more)

### Community 7 - "StringObject"
Cohesion: 0.03
Nodes (26): Amd, Base, Certificate, config_Picture, Creator, Enforce, ExcludeNS, GroupParent (+18 more)

### Community 8 - "XFAObject"
Cohesion: 0.03
Nodes (13): Acrobat, BatchOutput, Button, Compress, Fill, Medium, PageOffset, Para (+5 more)

### Community 9 - ".get"
Cohesion: 0.06
Nodes (30): Annotation, CaretAnnotation, CircleAnnotation, collectActions(), FileAttachmentAnnotation, getInheritableProperty(), getPdfColorArray(), getQuadPoints() (+22 more)

### Community 10 - "PartialEvaluator"
Cohesion: 0.06
Nodes (16): addLocallyCachedImageOps(), getStandardFontName(), getXfaFontDict(), getXfaFontName(), isKnownFontName(), isName(), isPDFFunction(), normalizeBlendMode() (+8 more)

### Community 11 - "LocaleSetNamespace"
Cohesion: 0.05
Nodes (13): CurrencySymbol, DatePattern, DateTimeSymbols, Day, Era, locale_set_Locale, LocaleSetNamespace, Meridiem (+5 more)

### Community 12 - ".compile"
Cohesion: 0.09
Nodes (13): AstArgument, AstBinaryOperation, AstLiteral, AstMin, AstNode, AstVariable, AstVariableDefinition, buildAddOperation() (+5 more)

### Community 13 - "Option01"
Cohesion: 0.03
Nodes (20): AddSilentPrint, AddViewerPreferences, Change, CompressLogicalStructure, config_Encrypt, ContentCopy, DocumentAssembly, Embed (+12 more)

### Community 14 - "ContentObject"
Cohesion: 0.04
Nodes (14): AlwaysEmbed, BehaviorOverride, ContentObject, DefaultTypeface, Exclude, ExData, NeverEmbed, Range (+6 more)

### Community 15 - ".getBytes"
Cohesion: 0.08
Nodes (8): Ascii85Stream, AsciiHexStream, CCITTFaxStream, DecodeStream, LZWStream, PredictorStream, RunLengthStream, StreamsSequenceStream

### Community 16 - ".getTextContent"
Cohesion: 0.06
Nodes (21): BaseLocalCache, LocalFunctionCache, LocalGStateCache, LocalImageCache, LocalTilingPatternCache, addFakeSpaces(), appendEOL(), applyInverseRotation() (+13 more)

### Community 17 - "Word64"
Cohesion: 0.07
Nodes (13): AES128Cipher, AES256Cipher, AESBaseCipher, Ag, ARCFourCipher, CipherTransformFactory, eg, isArrayEqual() (+5 more)

### Community 18 - "getStringOption"
Cohesion: 0.05
Nodes (20): Arc, Break, BreakAfter, BreakBefore, ChoiceList, config_Area, ContentArea, Filter (+12 more)

### Community 19 - ".has"
Cohesion: 0.06
Nodes (13): adjustMapping(), addPageDict(), addPageError(), generateFont(), getFamilyName(), getFontSubstitution(), isDict(), isRefsEqual() (+5 more)

### Community 20 - "XhtmlObject"
Cohesion: 0.06
Nodes (12): B, Body, br, Html, li, Ol, Span, Sub (+4 more)

### Community 21 - "Text"
Cohesion: 0.05
Nodes (9): BooleanElement, DateElement, DateTime, Decimal, Float, Integer, Text, Time (+1 more)

### Community 22 - ".put"
Cohesion: 0.07
Nodes (8): ChoiceWidgetAnnotation, getModificationDate(), NumberTree, StampAnnotation, StructTreePage, StructTreeRoot, updateXFA(), WidgetAnnotation

### Community 23 - ".push"
Cohesion: 0.05
Nodes (22): addChildren(), buildHuffmanTable(), computeIDs(), encodeToXmlString(), escapePDFName(), sanitizeTTProgram(), getIndexes(), getNewAnnotationsMap() (+14 more)

### Community 24 - "IntegerObject"
Cohesion: 0.05
Nodes (13): AdjustData, AdobeExtensionLevel, CompressObjectStream, Copies, CurrentPage, IntegerObject, Level, MsgId (+5 more)

### Community 26 - "ConnectionSetNamespace"
Cohesion: 0.06
Nodes (12): connection_set_Uri, ConnectionSetNamespace, EffectiveInputPolicy, EffectiveOutputPolicy, Operation, RootElement, SoapAction, SoapAddress (+4 more)

### Community 27 - ".compileGlyph"
Cohesion: 0.15
Nodes (5): Commands, CompiledFont, lookupCmap(), TrueTypeCompiled, Type2Compiled

### Community 28 - "Parser"
Cohesion: 0.11
Nodes (8): CipherTransform, Cmd, DecryptStream, FlateStream, isWhiteSpace(), Parser, run(), doRun()

### Community 29 - "FormatError"
Cohesion: 0.11
Nodes (17): expectInt(), expectString(), extendCMap(), FormatError, InvalidPDFException, isCmd(), parseBfChar(), parseBfRange() (+9 more)

### Community 30 - "CFFCompiler"
Cohesion: 0.12
Nodes (4): CFFCompiler, CFFIndex, CFFOffsetTracker, stringToBytes()

### Community 31 - "package.json"
Cohesion: 0.08
Nodes (22): name, private, type, version, autoprefixer, browser-image-compression, docx, jszip (+14 more)

### Community 32 - "downloadFile"
Cohesion: 0.10
Nodes (39): pdfstudio, tesseract.js, CropPDF, PDFToWord, ProtectPDF, UnlockPDF, WatermarkPDF, WordToPDF (+31 more)

### Community 33 - "ExclGroup"
Cohesion: 0.07
Nodes (6): Area, ExclGroup, getAvailableSpace(), getContainedChildren(), Subform, SubformSet

### Community 34 - "unreachable"
Cohesion: 0.10
Nodes (3): BaseStream, IdentityCMap, unreachable()

### Community 35 - "tools.spec.ts"
Cohesion: 0.17
Nodes (13): ref_fs, ref_path, @playwright/test, ref_url, getPdfTexts(), isPasswordProtected(), loadPdf(), openWithPassword() (+5 more)

### Community 36 - ".success"
Cohesion: 0.15
Nodes (11): ariaLabel(), CheckButton, Corner, Edge, fixTextIndent(), hasMargin(), isRequired(), jn (+3 more)

### Community 37 - "CFFParser"
Cohesion: 0.16
Nodes (4): CFFEncoding, CFFFDSelect, CFFParser, parseOperand()

### Community 38 - "readBit"
Cohesion: 0.19
Nodes (17): buildComponentData(), readBits(), decodeScan(), decodeBlock(), decodeHuffman(), decodeMcu(), readBit(), receive() (+9 more)

### Community 39 - ".toString"
Cohesion: 0.09
Nodes (8): parseNestedOrder(), parseOnOff(), parseOrder(), _collectJS(), MurmurHash3_64, RefSet, RefSetCache, StructElementNode

### Community 40 - "ot"
Cohesion: 0.11
Nodes (11): AbortException, DNLMarkerError, EOIMarkerError, JpxError, MissingPDFException, ot, ParserEOFException, PasswordException (+3 more)

### Community 41 - "dependencies"
Cohesion: 0.06
Nodes (32): dependencies, browser-image-compression, docx, jszip, lucide-react, mammoth, pdf-lib, pdfjs-dist (+24 more)

### Community 42 - ".onSymbolDictionary"
Cohesion: 0.12
Nodes (16): ContextCache, decodeBitmap(), decodeIAID(), decodeInteger(), decodeMMRBitmap(), decodeRefinement(), decodeTextRegion(), DecodingContext (+8 more)

### Community 43 - ".nextChar"
Cohesion: 0.21
Nodes (5): decrypt(), isHexDigit(), isSpecial(), PostScriptLexer, Type1Parser

### Community 44 - "XMLParserBase"
Cohesion: 0.14
Nodes (3): XFAParser, XMLParserBase, skipWs()

### Community 45 - "App.tsx"
Cohesion: 0.11
Nodes (23): lucide-react, react, react-router-dom, CompressPDF, DeletePages, ExtractPages, Home, OCRPDF (+15 more)

### Community 46 - "SplitPDF.tsx"
Cohesion: 0.21
Nodes (21): OrganizePDF, PageGrid(), PageGridItem, PageGridProps, ProcessingSuccess(), DeletePages(), ExtractPages(), OrganizePDF() (+13 more)

### Community 47 - "Value"
Cohesion: 0.12
Nodes (5): Caption, Draw, Field, _setValue(), Value

### Community 48 - "PDFImage"
Cohesion: 0.09
Nodes (9): assert(), convertBlackAndWhiteToRGBA(), convertToRGBA(), decodeAndClamp(), ImageResizer, PDFImage, RegionalImageCache, resizeImageMask() (+1 more)

### Community 49 - "ToolLayout.tsx"
Cohesion: 0.22
Nodes (8): AddPageNumbers, UnsupportedOffice, ToolHeader(), ToolLayout(), ToolLayoutProps, AddPageNumbers(), addPageNumbersToPDF(), PageNumberOptions

### Community 50 - ".[jr]"
Cohesion: 0.23
Nodes (16): applyAssist(), checkDimensions(), computeBbox(), createWrapper(), fixDimensions(), getBorderDims(), handleBreak(), handleOverflow() (+8 more)

### Community 51 - ".convert"
Cohesion: 0.05
Nodes (27): amendFallbackToUnicode(), applyStandardFontGlyphMap(), buildToFontChar(), createCmapTable(), createNameTable(), createOS2Table(), createPostscriptName(), createPostTable() (+19 more)

### Community 52 - "find"
Cohesion: 0.11
Nodes (9): find(), FontFinder, FontInfo, FontSelector, getCurrentPara(), selectFont(), setFontFamily(), setPara() (+1 more)

### Community 55 - "Glyph"
Cohesion: 0.07
Nodes (10): CompositeGlyph, Contour, getFloat214(), getInt16(), getInt8(), getUint32(), GlyfTable, Glyph (+2 more)

### Community 56 - ".constructor"
Cohesion: 0.23
Nodes (3): getB(), MeshShading, MeshStreamReader

### Community 57 - "BasePdfManager"
Cohesion: 0.12
Nodes (3): BasePdfManager, loadDocument(), startWorkerTask()

### Community 58 - "SimpleDOMNode"
Cohesion: 0.14
Nodes (3): DatasetXMLParser, SimpleDOMNode, SimpleXMLParser

### Community 59 - "JPGToPDF.tsx"
Cohesion: 0.23
Nodes (12): JPGToPDF, PDFToJPG, ImageItem, JPGToPDF(), PDFToJPG(), convertImagesToPDF(), convertPDFToImages(), getImageDataAndType() (+4 more)

### Community 60 - ".add"
Cohesion: 0.21
Nodes (9): compileCharString(), bezierCurveTo(), lineTo(), moveTo(), compileGlyf(), lineTo(), moveTo(), quadraticCurveTo() (+1 more)

### Community 61 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 63 - ".process"
Cohesion: 0.07
Nodes (9): addHex(), BinaryCMapReader, BinaryCMapStream, CMap, CMapFactory, createBuiltInCMap(), hexToInt(), hexToStr() (+1 more)

### Community 64 - "Lexer"
Cohesion: 0.14
Nodes (4): EvaluatorPreprocessor, Lexer, Linearization, getInt()

### Community 65 - "PDFWorkerStreamReader"
Cohesion: 0.12
Nodes (3): PDFWorkerStream, PDFWorkerStreamRangeReader, PDFWorkerStreamReader

### Community 66 - "Builder"
Cohesion: 0.17
Nodes (3): Builder, Empty, UnknownNamespace

### Community 68 - ".checkAndRepair"
Cohesion: 0.09
Nodes (19): adjustWidths(), bytesToString(), convertCidString(), Font, readNameTable(), readOpenTypeHeader(), readTableEntry(), readTables() (+11 more)

### Community 69 - ".parse"
Cohesion: 0.28
Nodes (3): parseCff(), PDFFunction, toNumberArray()

### Community 70 - "TextMeasure"
Cohesion: 0.17
Nodes (4): i, layoutText(), P, TextMeasure

### Community 73 - "PaperForge — 100% Client-Side Personal PDF Suite"
Cohesion: 0.15
Nodes (12): Automated End-to-End Tests, How to Import & Deploy to Vercel (Zero Cost), Key Highlights, License, Local Setup & Development, PaperForge — 100% Client-Side Personal PDF Suite, Prerequisites, Quickstart (+4 more)

### Community 79 - "MergePDF.tsx"
Cohesion: 0.17
Nodes (18): MergePDF, FileList(), FileListProps, CompressPDF(), MergePDF(), CompressionLevel, CompressionMode, CompressionResult (+10 more)

### Community 85 - ".wrap"
Cohesion: 0.16
Nodes (5): CFFCharset, CFFDict, CFFHeader, CFFPrivateDict, CFFTopDict

### Community 92 - "setupDoc"
Cohesion: 0.18
Nodes (7): NetworkPdfManager, ensureNotTerminated(), setupDoc(), onFailure(), onSuccess(), pdfManagerReady(), WorkerTask

### Community 94 - "processSegment"
Cohesion: 0.25
Nodes (8): Jbig2Image, processSegment(), processSegments(), readInt8(), readRegionSegmentInformation(), readSegmentHeader(), readSegments(), readUint32()

### Community 96 - "Datasets"
Cohesion: 0.20
Nodes (3): Datasets, datasets_Data, DatasetsNamespace

### Community 100 - "._bindItems"
Cohesion: 0.28
Nodes (4): createDataNode(), createText(), parseExpression(), searchNode()

### Community 110 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 111 - "Feature Status & Implementation Matrix"
Cohesion: 0.33
Nodes (5): 1. Core PDF Tools, 2. Editing & Annotation Tools, 3. Advanced Tools, Encryption & Conversions, 4. Test Suite Summary, Feature Status & Implementation Matrix

### Community 112 - "addHTML"
Cohesion: 0.29
Nodes (3): addHTML(), createLine(), flushHTML()

### Community 115 - "readFileBytes"
Cohesion: 0.20
Nodes (13): pdf-lib, AddTextPDF, AddTextPDF(), PDFMetadata(), PDFMetadata, readPDFMetadata(), updatePDFMetadata(), rotatePDFPages() (+5 more)

## Knowledge Gaps
- **233 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+228 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 931 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **87 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ConfigNamespace` connect `ConfigNamespace` to `pdf.worker.min.mjs`, `OptionObject`, `XFAObjectArray`, `TemplateCache`, `StringObject`, `XFAObject`, `Option01`, `ContentObject`, `getStringOption`, `Equate`, `Common`, `LabelPrinter`, `IntegerObject`, `.add`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Why does `warn()` connect `.push` to `pdf.worker.min.mjs`, `Dict`, `ConfigNamespace`, `shadow`, `.get`, `PartialEvaluator`, `ContentObject`, `.getTextContent`, `Word64`, `.has`, `Text`, `.put`, `.compileGlyph`, `Parser`, `FormatError`, `CFFCompiler`, `.success`, `CFFParser`, `readBit`, `.toString`, `.onSymbolDictionary`, `PDFImage`, `.[jr]`, `.convert`, `find`, `._getPageIndex`, `.add`, `Lexer`, `Builder`, `.checkAndRepair`, `._bindElement`, `.constructor`, `Template`, `AppearanceStreamEvaluator`, `setupDoc`, `GlobalImageCache`, `XFAFactory`, `JpegStream`, `._bindItems`, `AnnotationBorderStyle`, `IndexedCS`, `CalGrayCS`, `CFFFont`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Why does `shadow()` connect `shadow` to `pdf.worker.min.mjs`, `Dict`, `ConfigNamespace`, `.get`, `PartialEvaluator`, `.getTextContent`, `.has`, `.push`, `Parser`, `CFFCompiler`, `unreachable`, `.onSymbolDictionary`, `PDFImage`, `.add`, `Jbig2Stream`, `Lexer`, `.checkAndRepair`, `LabCS`, `.wrap`, `ColorSpace`, `HTMLResult`, `AppearanceStreamEvaluator`, `XFAFactory`, `JpegStream`, `ArithmeticDecoder`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _233 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `pdf.worker.min.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.012609185686108764 - nodes in this community are weakly interconnected._
- **Should `OptionObject` be split into smaller, more focused modules?**
  _Cohesion score 0.018691588785046728 - nodes in this community are weakly interconnected._
- **Should `Dict` be split into smaller, more focused modules?**
  _Cohesion score 0.051615051615051616 - nodes in this community are weakly interconnected._