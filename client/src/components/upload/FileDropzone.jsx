// Purpose: Accepts documents through file selection or drag and drop.

import { motion, AnimatePresence } from "framer-motion";
import { FiUploadCloud, FiPlus } from "react-icons/fi";
import { getFileIcon } from "../../utils/fileIcons";

function FileDropzone({
  hasAnyFiles,
  files,
  processedFileNames,
  needsProcessing,
  loading,
  error,
  removeFile,
  handleFilesChange,
  handleUpload,
  children,
}) {
  return (
    <AnimatePresence mode="wait">
      {/* EMPTY STATE */}
      {!hasAnyFiles && (
        <motion.div
          key="empty-state"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="dl-surface-subtle dl-dropzone flex flex-col items-center rounded-3xl px-4 py-8 text-center sm:px-8 sm:py-11"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--dl-stroke)] bg-[var(--dl-accent-soft)] text-[var(--dl-accent)]">
            <FiUploadCloud className="text-3xl" />
          </div>

          <h2 className="mt-5 text-lg font-semibold tracking-tight text-[var(--dl-text)] sm:text-xl">
            Bring your documents into focus
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--dl-muted)]">
            Add files to create clear summaries, useful notes, and grounded answers.
          </p>
          <p className="mt-4 text-xs text-[var(--dl-muted)]">
            Drag & drop files here, or click to browse.
          </p>

          <label
            htmlFor="fileUpload"
            className="dl-primary mt-6 inline-flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            <FiUploadCloud className="text-lg" />
            Select Documents / Images
          </label>

          <input
            id="fileUpload"
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.webp"
            onChange={handleFilesChange}
            className="hidden"
          />
        </motion.div>
      )}

      {/* ACTIVE STATE */}
      {hasAnyFiles && (
        <motion.div
          key="active-state"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="min-w-0 flex-1 truncate text-lg font-semibold text-[var(--dl-text)] sm:text-xl">
              {processedFileNames.length > 0 && !needsProcessing
                ? processedFileNames.length > 1
                  ? `${processedFileNames.length} documents ready`
                  : processedFileNames[0]
                : "Your files"}
            </h2>

            <label
              htmlFor="fileUploadPersistent"
              className="dl-icon-control inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm"
            >
              <FiPlus className="text-base" />
              Add files
            </label>
            <input
              id="fileUploadPersistent"
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.webp"
              onChange={handleFilesChange}
              className="hidden"
            />
          </div>

          <AnimatePresence>
            {files.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6"
              >
                {files.map((file, index) => (
                  <motion.div
                    key={`${file.name}-${file.size}-${index}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    className="dl-surface-subtle flex items-center justify-between gap-3 rounded-2xl p-3.5 sm:p-4"
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0 flex-1">
                      <span className="text-2xl shrink-0">
                        {getFileIcon(file.name)}
                      </span>
                      <div className="overflow-hidden min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--dl-text)]">
                          {file.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--dl-muted)]">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--dl-stroke)] bg-[var(--dl-error-bg)] text-sm text-[var(--dl-error-text)] transition hover:brightness-95"
                    >
                      ✕
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {needsProcessing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex justify-center mb-2"
              >
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleUpload}
                  disabled={loading}
                  className="dl-primary cursor-pointer rounded-xl px-6 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{
                          repeat: Infinity,
                          duration: 1,
                          ease: "linear",
                        }}
                        className="inline-block h-4 w-4 rounded-full border-2 border-[var(--dl-accent-soft)] border-t-[var(--dl-accent)]"
                      />
                      Processing...
                    </span>
                  ) : (
                    "Process Documents"
                  )}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-3 text-center text-sm text-[var(--dl-error-text)]"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default FileDropzone;