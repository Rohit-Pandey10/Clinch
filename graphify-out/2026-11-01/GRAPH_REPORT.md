# Graph Report - toolkit  (2026-11-01)

## Corpus Check
- 66 files · ~42,278 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .css 1)

## Summary
- 3447 nodes · 8592 edges · 166 communities (89 shown, 77 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `28773c3d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- pdf.worker.min.mjs
- OptionObject
- Dict
- XFAObjectArray
- TemplateNamespace
- ConfigNamespace
- .has
- StringObject
- XFAObject
- .get
- PartialEvaluator
- LocaleSetNamespace
- .compile
- Option01
- ContentObject
- DecodeStream
- .getTextContent
- .constructor
- getStringOption
- warn
- XhtmlObject
- Text
- .createDocumentHandler
- .push
- IntegerObject
- ChunkedStream
- ConnectionSetNamespace
- .add
- Parser
- XRef
- CFFCompiler
- package.json
- downloadFile
- ExclGroup
- unreachable
- FormatError
- .success
- CFFParser
- readBit
- .toString
- assert
- dependencies
- .onSymbolDictionary
- .constructor
- XMLParserBase
- react
- SplitPDF.tsx
- Value
- .buildPaintImageXObject
- App.tsx
- .[jr]
- .convert
- find
- .getBytes
- shadow
- .parse
- .constructor
- BasePdfManager
- SimpleDOMNode
- JPGToPDF.tsx
- Button.tsx
- compilerOptions
- .process
- CMap
- Lexer
- PDFWorkerStreamReader
- Builder
- Stream
- .checkAndRepair
- .fallbackToSystemFont
- TextMeasure
- ._bindElement
- LabCS
- SimpleSegmentVisitor
- Page
- onFailure
- Glyph
- XmlObject
- ToolLayout.tsx
- MergePDF.tsx
- toStyle
- info
- NullOptimizer
- AlternateCS
- CalRGBCS
- CFFDict
- ColorSpace
- PDFFunctionFactory
- Word64
- ImageResizer
- JpegImage
- EvaluatorPreprocessor
- setupDoc
- GlobalImageCache
- processSegment
- XFAFactory
- Datasets
- JpegStream
- Util
- WordToPDF.tsx
- ._bindItems
- CFFStrings
- Color
- Button
- Font
- HuffmanTable
- MetadataParser
- PostScriptToken
- ToUnicodeMap
- XFAAttribute
- compilerOptions
- Feature Status & Implementation Matrix
- addHTML
- AnnotationBorderStyle
- IndexedCS
- AddTextPDF.tsx
- WatermarkPDF.tsx
- IdentityToUnicodeMap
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
- EquateRange
- EvalState
- ImageEdit
- Linear
- Margin
- Occur
- Overflow
- Radial
- Solid
- Type1CharString
- BreakBefore
- Comb
- Equate
- .log
- DateTimeEdit
- EncryptData
- fonts_Glyph
- KeyUsage
- Line
- Manifest
- Message
- Name
- PasswordEdit
- Reasons
- Script
- SignData
- Signing
- template_Font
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
- `4. Privacy & Deployment Verification` --references--> `manualChunks()`  [INFERRED]
  FEATURE_STATUS.md → vite.config.ts
- `FileList()` --calls--> `formatFileSize()`  [EXTRACTED]
  src/components/upload/FileList.tsx → src/utils/formatFileSize.ts
- `AddPageNumbers()` --calls--> `parsePageRangeString()`  [EXTRACTED]
  src/pages/AddPageNumbers.tsx → src/services/pdf/split.ts
- `AddPageNumbers()` --calls--> `downloadFile()`  [EXTRACTED]
  src/pages/AddPageNumbers.tsx → src/utils/download.ts
- `AddTextPDF()` --calls--> `parsePageRangeString()`  [EXTRACTED]
  src/pages/AddTextPDF.tsx → src/services/pdf/split.ts

## Import Cycles
- None detected.

## Communities (166 total, 77 thin omitted)

### Community 0 - "pdf.worker.min.mjs"
Cohesion: 0.01
Nodes (166): Aa, ai, Ar, As, ba, Bi, bidi(), Bn (+158 more)

### Community 1 - "OptionObject"
Cohesion: 0.02
Nodes (35): ADBE_JSConsole, ADBE_JSDebugger, Attributes, AutoSave, config_Validate, Conformance, Destination, DigestMethod (+27 more)

### Community 2 - "Dict"
Cohesion: 0.04
Nodes (22): ButtonWidgetAnnotation, ChoiceWidgetAnnotation, codePointIter(), DefaultAppearanceEvaluator, Dict, ErrorFont, escapeString(), FakeUnicodeFont (+14 more)

### Community 3 - "XFAObjectArray"
Cohesion: 0.02
Nodes (28): Acrobat, Agent, Common, Config, config_FontInfo, ConnectionSet, Data, Desc (+20 more)

### Community 4 - "TemplateNamespace"
Cohesion: 0.02
Nodes (29): AppearanceFilter, Arc, Assist, Barcode, Bind, BindItems, Bookend, Break (+21 more)

### Community 5 - "ConfigNamespace"
Cohesion: 0.02
Nodes (26): Acrobat7, Cache, Compression, config_Encryption, config_Message, config_Script, config_Template, ConfigNamespace (+18 more)

### Community 6 - ".has"
Cohesion: 0.06
Nodes (20): Catalog, appendIfJavaScriptDict(), addPageDict(), parseNestedOrder(), parseOnOff(), parseOrder(), _collectJS(), fetchDest() (+12 more)

### Community 7 - "StringObject"
Cohesion: 0.03
Nodes (26): Amd, Base, Certificate, config_Picture, Creator, Enforce, ExcludeNS, GroupParent (+18 more)

### Community 8 - "XFAObject"
Cohesion: 0.03
Nodes (17): BatchOutput, Certificates, Compress, config_Area, DefaultUi, Event, Fill, Items (+9 more)

### Community 9 - ".get"
Cohesion: 0.06
Nodes (20): Annotation, CaretAnnotation, CircleAnnotation, collectActions(), FileAttachmentAnnotation, getInheritableProperty(), getPdfColorArray(), getRgbColor() (+12 more)

### Community 10 - "PartialEvaluator"
Cohesion: 0.07
Nodes (15): addLocallyCachedImageOps(), getQuadPoints(), getTilingPatternIR(), getTransformMatrix(), isNumberArray(), isPDFFunction(), lookupMatrix(), lookupNormalRect() (+7 more)

### Community 11 - "LocaleSetNamespace"
Cohesion: 0.03
Nodes (25): CalendarSymbols, CurrencySymbol, CurrencySymbols, DatePattern, DatePatterns, DateTimeSymbols, Day, DayNames (+17 more)

### Community 12 - ".compile"
Cohesion: 0.05
Nodes (19): AstArgument, AstBinaryOperation, AstLiteral, AstMin, AstNode, AstVariable, AstVariableDefinition, buildAddOperation() (+11 more)

### Community 13 - "Option01"
Cohesion: 0.03
Nodes (20): AddSilentPrint, AddViewerPreferences, Change, CompressLogicalStructure, config_Encrypt, ContentCopy, DocumentAssembly, Embed (+12 more)

### Community 14 - "ContentObject"
Cohesion: 0.04
Nodes (14): AlwaysEmbed, BehaviorOverride, ContentObject, DefaultTypeface, Exclude, ExData, NeverEmbed, Range (+6 more)

### Community 15 - "DecodeStream"
Cohesion: 0.05
Nodes (11): Ascii85Stream, AsciiHexStream, CCITTFaxStream, DecodeStream, Jbig2Stream, JpxStream, LZWStream, NullStream (+3 more)

### Community 16 - ".getTextContent"
Cohesion: 0.07
Nodes (20): BaseLocalCache, LocalGStateCache, LocalImageCache, LocalTilingPatternCache, addFakeSpaces(), appendEOL(), applyInverseRotation(), buildTextContentItem() (+12 more)

### Community 17 - ".constructor"
Cohesion: 0.09
Nodes (12): AES128Cipher, AES256Cipher, AESBaseCipher, Ag, ARCFourCipher, CipherTransformFactory, isArrayEqual(), NullCipher (+4 more)

### Community 18 - "getStringOption"
Cohesion: 0.10
Nodes (8): getFloat(), getInteger(), getKeyword(), getMeasurement(), getRatio(), getRelevant(), getStringOption(), LockDocument

### Community 19 - "warn"
Cohesion: 0.06
Nodes (8): adjustMapping(), addPageError(), createValidAbsoluteUrl(), readOpenTypeHeader(), normalizeBlendMode(), PDFDocument, stringToUTF8String(), warn()

### Community 20 - "XhtmlObject"
Cohesion: 0.05
Nodes (13): B, Body, Html, i, li, Ol, P, Span (+5 more)

### Community 21 - "Text"
Cohesion: 0.05
Nodes (9): BooleanElement, DateElement, DateTime, Decimal, Float, Integer, Text, Time (+1 more)

### Community 22 - ".createDocumentHandler"
Cohesion: 0.09
Nodes (4): AnnotationFactory, getNewAnnotationsMap(), isRefsEqual(), StructTreeRoot

### Community 23 - ".push"
Cohesion: 0.09
Nodes (21): addChildren(), computeIDs(), encodeToXmlString(), escapePDFName(), generateFont(), getFamilyName(), getFontSubstitution(), getIndexes() (+13 more)

### Community 24 - "IntegerObject"
Cohesion: 0.05
Nodes (13): AdjustData, AdobeExtensionLevel, CompressObjectStream, Copies, CurrentPage, IntegerObject, Level, MsgId (+5 more)

### Community 25 - "ChunkedStream"
Cohesion: 0.08
Nodes (4): arrayBuffersToBytes(), ChunkedStream, ChunkedStreamManager, MissingDataException

### Community 26 - "ConnectionSetNamespace"
Cohesion: 0.06
Nodes (12): connection_set_Uri, ConnectionSetNamespace, EffectiveInputPolicy, EffectiveOutputPolicy, Operation, RootElement, SoapAction, SoapAddress (+4 more)

### Community 27 - ".add"
Cohesion: 0.09
Nodes (15): Commands, compileCharString(), bezierCurveTo(), lineTo(), moveTo(), CompiledFont, compileGlyf(), lineTo() (+7 more)

### Community 28 - "Parser"
Cohesion: 0.14
Nodes (7): CipherTransform, DecryptStream, getUint16(), isWhiteSpace(), Parser, run(), doRun()

### Community 29 - "XRef"
Cohesion: 0.09
Nodes (7): InvalidPDFException, JpxError, ot, ParserEOFException, XRef, XRefEntryException, XRefParseException

### Community 30 - "CFFCompiler"
Cohesion: 0.14
Nodes (4): CFFCompiler, CFFIndex, CFFOffsetTracker, stringToBytes()

### Community 31 - "package.json"
Cohesion: 0.07
Nodes (26): name, private, scripts, build, dev, postinstall, preview, type (+18 more)

### Community 32 - "downloadFile"
Cohesion: 0.13
Nodes (20): pdf-lib, CropPDF, OrganizePDF, UnlockPDF, ProcessingIndicator(), ProcessingIndicatorProps, CropPDF(), OCRPDF() (+12 more)

### Community 33 - "ExclGroup"
Cohesion: 0.07
Nodes (6): Area, ExclGroup, getAvailableSpace(), getContainedChildren(), Subform, SubformSet

### Community 34 - "unreachable"
Cohesion: 0.10
Nodes (3): BaseStream, IdentityCMap, unreachable()

### Community 35 - "FormatError"
Cohesion: 0.17
Nodes (17): CMapFactory, expectInt(), expectString(), extendCMap(), FormatError, isCmd(), Linearization, getInt() (+9 more)

### Community 36 - ".success"
Cohesion: 0.12
Nodes (10): Corner, Edge, fixTextIndent(), getCurrentPara(), hasMargin(), HTMLResult, jn, mapStyle() (+2 more)

### Community 37 - "CFFParser"
Cohesion: 0.13
Nodes (6): CFFCharset, CFFEncoding, CFFFDSelect, CFFHeader, CFFParser, parseOperand()

### Community 38 - "readBit"
Cohesion: 0.14
Nodes (19): buildComponentData(), readBits(), decodeScan(), decodeBlock(), decodeHuffman(), decodeMcu(), readBit(), receive() (+11 more)

### Community 39 - ".toString"
Cohesion: 0.11
Nodes (4): MurmurHash3_64, RefSetCache, StructElementNode, StructTreePage

### Community 40 - "assert"
Cohesion: 0.11
Nodes (9): AbortException, assert(), MessageHandler, MissingPDFException, toRomanNumerals(), UnexpectedResponseException, UnknownErrorException, WorkerMessageHandler (+1 more)

### Community 41 - "dependencies"
Cohesion: 0.08
Nodes (23): dependencies, browser-image-compression, docx, jszip, lucide-react, mammoth, pdf-lib, pdfjs-dist (+15 more)

### Community 42 - ".onSymbolDictionary"
Cohesion: 0.17
Nodes (11): decodeIAID(), decodeInteger(), decodeRefinement(), decodeTextRegion(), getCustomHuffmanTable(), getStandardTable(), HuffmanLine, Jbig2Error (+3 more)

### Community 43 - ".constructor"
Cohesion: 0.16
Nodes (5): decrypt(), findBlock(), isHexDigit(), Type1Font, Type1Parser

### Community 44 - "XMLParserBase"
Cohesion: 0.14
Nodes (3): XFAParser, XMLParserBase, skipWs()

### Community 45 - "react"
Cohesion: 0.19
Nodes (14): lucide-react, react, react-router-dom, Home, DynamicIcon(), DynamicIconProps, ICON_MAP, ToolCard() (+6 more)

### Community 46 - "SplitPDF.tsx"
Cohesion: 0.27
Nodes (16): RotatePDF, PageGrid(), PageGridItem, PageGridProps, DeletePages(), ExtractPages(), RotatePDF(), SplitPDF() (+8 more)

### Community 47 - "Value"
Cohesion: 0.10
Nodes (6): Caption, Draw, Field, Image, _setValue(), Value

### Community 48 - ".buildPaintImageXObject"
Cohesion: 0.18
Nodes (5): convertBlackAndWhiteToRGBA(), convertToRGBA(), decodeAndClamp(), PDFImage, resizeImageMask()

### Community 49 - "App.tsx"
Cohesion: 0.12
Nodes (13): AddPageNumbers, CompressPDF, DeletePages, ExtractPages, MergePDF, OCRPDF, Privacy, SplitPDF (+5 more)

### Community 50 - ".[jr]"
Cohesion: 0.24
Nodes (16): applyAssist(), checkDimensions(), computeBbox(), createWrapper(), fixDimensions(), getBorderDims(), handleBreak(), handleOverflow() (+8 more)

### Community 51 - ".convert"
Cohesion: 0.15
Nodes (14): createCmapTable(), createNameTable(), createOS2Table(), createPostscriptName(), createPostTable(), getCharCodes(), getUnicodeRangeFor(), OpenTypeFileBuilder (+6 more)

### Community 52 - "find"
Cohesion: 0.14
Nodes (7): find(), FontFinder, FontInfo, FontSelector, selectFont(), setFontFamily(), stripQuotes()

### Community 53 - ".getBytes"
Cohesion: 0.16
Nodes (4): bytesToString(), FlateStream, getFontFileType(), isTrueTypeCollectionFile()

### Community 54 - "shadow"
Cohesion: 0.13
Nodes (3): FeatureTest, shadow(), toHexUtil()

### Community 55 - ".parse"
Cohesion: 0.12
Nodes (6): Contour, getFloat214(), getInt16(), getInt8(), GlyphHeader, SimpleGlyph

### Community 56 - ".constructor"
Cohesion: 0.23
Nodes (3): getB(), MeshShading, MeshStreamReader

### Community 58 - "SimpleDOMNode"
Cohesion: 0.14
Nodes (3): DatasetXMLParser, SimpleDOMNode, SimpleXMLParser

### Community 59 - "JPGToPDF.tsx"
Cohesion: 0.20
Nodes (14): JPGToPDF, PDFToJPG, ProcessingError(), ProcessingErrorProps, ImageItem, JPGToPDF(), PDFToJPG(), convertImagesToPDF() (+6 more)

### Community 60 - "Button.tsx"
Cohesion: 0.22
Nodes (12): PDFToWord, Button(), ButtonProps, ProcessingSuccess(), ProcessingSuccessProps, CompressPDF(), PDFToWord(), CompressionLevel (+4 more)

### Community 61 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 62 - ".process"
Cohesion: 0.21
Nodes (7): addHex(), BinaryCMapReader, BinaryCMapStream, createBuiltInCMap(), hexToInt(), hexToStr(), incHex()

### Community 64 - "Lexer"
Cohesion: 0.18
Nodes (4): isSpecial(), Lexer, PostScriptLexer, toHexDigit()

### Community 65 - "PDFWorkerStreamReader"
Cohesion: 0.12
Nodes (3): PDFWorkerStream, PDFWorkerStreamRangeReader, PDFWorkerStreamReader

### Community 66 - "Builder"
Cohesion: 0.17
Nodes (3): Builder, Empty, UnknownNamespace

### Community 67 - "Stream"
Cohesion: 0.12
Nodes (4): FontRendererFactory, getUint32(), parseCff(), Stream

### Community 68 - ".checkAndRepair"
Cohesion: 0.20
Nodes (11): adjustWidths(), readNameTable(), readTableEntry(), readTables(), sanitizeGlyph(), sanitizeTTProgram(), int16(), isMacNameRecord() (+3 more)

### Community 69 - ".fallbackToSystemFont"
Cohesion: 0.18
Nodes (9): applyStandardFontGlyphMap(), buildToFontChar(), getEncoding(), getSubroutineBias(), getUnicodeForGlyph(), recoverGlyphName(), type1FontGlyphMapping(), wi (+1 more)

### Community 70 - "TextMeasure"
Cohesion: 0.19
Nodes (3): br, layoutText(), TextMeasure

### Community 73 - "SimpleSegmentVisitor"
Cohesion: 0.22
Nodes (5): ContextCache, decodeBitmap(), decodeMMRBitmap(), DecodingContext, SimpleSegmentVisitor

### Community 75 - "onFailure"
Cohesion: 0.18
Nodes (5): finishWorkerTask(), loadDocument(), onFailure(), startWorkerTask(), WorkerTask

### Community 76 - "Glyph"
Cohesion: 0.20
Nodes (3): CompositeGlyph, GlyfTable, Glyph

### Community 78 - "ToolLayout.tsx"
Cohesion: 0.22
Nodes (9): PDFMetadata, ProtectPDF, ToolHeader(), ToolLayout(), ToolLayoutProps, PDFMetadata(), PDFMetadata, readPDFMetadata() (+1 more)

### Community 79 - "MergePDF.tsx"
Cohesion: 0.30
Nodes (9): FileList(), FileListProps, MergePDF(), mergePDFs(), getPageCount(), getPDFDocument(), renderPageThumbnail(), ToolCategory (+1 more)

### Community 80 - "toStyle"
Cohesion: 0.26
Nodes (6): ariaLabel(), CheckButton, ChoiceList, isRequired(), TextEdit, toStyle()

### Community 85 - "CFFDict"
Cohesion: 0.20
Nodes (3): CFFDict, CFFPrivateDict, CFFTopDict

### Community 91 - "EvaluatorPreprocessor"
Cohesion: 0.20
Nodes (3): AppearanceStreamEvaluator, EvaluatorPreprocessor, LocalColorSpaceCache

### Community 92 - "setupDoc"
Cohesion: 0.31
Nodes (5): NetworkPdfManager, ensureNotTerminated(), setupDoc(), onSuccess(), pdfManagerReady()

### Community 94 - "processSegment"
Cohesion: 0.25
Nodes (8): Jbig2Image, processSegment(), processSegments(), readInt8(), readRegionSegmentInformation(), readSegmentHeader(), readSegments(), readUint32()

### Community 96 - "Datasets"
Cohesion: 0.20
Nodes (3): Datasets, datasets_Data, DatasetsNamespace

### Community 99 - "WordToPDF.tsx"
Cohesion: 0.29
Nodes (7): docx, mammoth, WordToPDF, WordToPDF(), convertWordToPDF(), validateDocxFile(), ValidationResult

### Community 100 - "._bindItems"
Cohesion: 0.28
Nodes (4): createDataNode(), createText(), parseExpression(), searchNode()

### Community 103 - "Button"
Cohesion: 0.25
Nodes (4): a, Button, fixURL(), recoverJsURL()

### Community 110 - "compilerOptions"
Cohesion: 0.25
Nodes (7): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, include

### Community 111 - "Feature Status & Implementation Matrix"
Cohesion: 0.29
Nodes (6): 1. Core PDF Tools (Phase 1 & Phase 2), 2. Editing & Annotation Tools (Phase 3), 3. Advanced Tools & Conversions (Phase 4), 4. Privacy & Deployment Verification, Feature Status & Implementation Matrix, manualChunks()

### Community 112 - "addHTML"
Cohesion: 0.29
Nodes (3): addHTML(), createLine(), flushHTML()

### Community 115 - "AddTextPDF.tsx"
Cohesion: 0.48
Nodes (5): AddTextPDF, AddTextPDF(), addTextToPDF(), hexToRgb(), TextAnnotationOptions

### Community 116 - "WatermarkPDF.tsx"
Cohesion: 0.48
Nodes (5): WatermarkPDF, WatermarkPDF(), addWatermarkToPDF(), hexToRgb(), WatermarkOptions

### Community 118 - "BaseShading"
Cohesion: 0.33
Nodes (3): BaseShading, DummyShading, RadialAxialShading

## Knowledge Gaps
- **214 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+209 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 905 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **77 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ConfigNamespace` connect `ConfigNamespace` to `pdf.worker.min.mjs`, `OptionObject`, `XFAObjectArray`, `EquateRange`, `StringObject`, `XFAObject`, `Option01`, `ContentObject`, `Equate`, `.log`, `IntegerObject`, `.add`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Why does `warn()` connect `warn` to `pdf.worker.min.mjs`, `Dict`, `XFAObjectArray`, `.has`, `.get`, `PartialEvaluator`, `ContentObject`, `DecodeStream`, `.getTextContent`, `.constructor`, `Type1CharString`, `.log`, `Text`, `.createDocumentHandler`, `.push`, `.add`, `Parser`, `XRef`, `CFFCompiler`, `FormatError`, `.success`, `CFFParser`, `readBit`, `.toString`, `.onSymbolDictionary`, `.constructor`, `.buildPaintImageXObject`, `.[jr]`, `.getBytes`, `Lexer`, `Builder`, `.checkAndRepair`, `._bindElement`, `Page`, `toStyle`, `ImageResizer`, `EvaluatorPreprocessor`, `setupDoc`, `GlobalImageCache`, `XFAFactory`, `JpegStream`, `._bindItems`, `Font`, `AnnotationBorderStyle`, `IndexedCS`, `CalGrayCS`, `CFFFont`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `XFAObject` connect `XFAObject` to `pdf.worker.min.mjs`, `signature_Signature`, `XFAObjectArray`, `TemplateNamespace`, `ConfigNamespace`, `Border`, `EquateRange`, `ImageEdit`, `Linear`, `Margin`, `LocaleSetNamespace`, `Occur`, `Overflow`, `ContentObject`, `Radial`, `BreakBefore`, `Comb`, `Equate`, `.log`, `DateTimeEdit`, `EncryptData`, `Solid`, `KeyUsage`, `Line`, `Manifest`, `ConnectionSetNamespace`, `Message`, `PasswordEdit`, `Reasons`, `.add`, `SignData`, `Signing`, `ExclGroup`, `template_Font`, `TimeStamp`, `.success`, `Value`, `Dict`, `.compile`, `Builder`, `XmlObject`, `toStyle`, `Datasets`, `warn`, `._bindItems`, `Stylesheet`, `Color`, `Button`, `XFAAttribute`, `.push`, `PageArea`, `xdp_Xdp`, `Traverse`, `Root`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _214 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `pdf.worker.min.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.012272727272727272 - nodes in this community are weakly interconnected._
- **Should `OptionObject` be split into smaller, more focused modules?**
  _Cohesion score 0.019230769230769232 - nodes in this community are weakly interconnected._
- **Should `Dict` be split into smaller, more focused modules?**
  _Cohesion score 0.040962919821393905 - nodes in this community are weakly interconnected._