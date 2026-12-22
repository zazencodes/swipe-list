import Foundation

/// Starts the ingestion worker as soon as the app queues something, when the worker runs on this Mac.
/// That Mac has an executable at `~/.config/swipe/start-worker`, which the `swipe` CLI runs too.
/// Anywhere else, the item waits for the worker's next scheduled check.
public enum WorkerStarter {
    public static func path() -> URL {
        SwipeCLIConfig.path().deletingLastPathComponent().appendingPathComponent("start-worker")
    }

    public static func start(_ file: URL = path()) async throws {
        // Does not follow a link, so a link to a missing script fails below.
        guard (try? FileManager.default.attributesOfItem(atPath: file.path)) != nil else { return }
        try await Task.detached {
            let process = Process()
            let errors = Pipe()
            process.executableURL = file
            process.standardInput = FileHandle.nullDevice
            process.standardOutput = FileHandle.nullDevice
            process.standardError = errors
            do {
                try process.run()
            } catch {
                throw failure(error.localizedDescription)
            }
            let output = String(decoding: errors.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
            process.waitUntilExit()
            guard process.terminationStatus == 0 else {
                throw failure(output.trimmingCharacters(in: .whitespacesAndNewlines))
            }
        }.value
    }

    private static func failure(_ reason: String) -> APIError {
        APIError(status: nil, code: "worker_not_started", message: "The item is queued, but the worker did not start: \(reason)")
    }
}
